import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTuyaClient, sign, TuyaError } from '../src/tuya.js';

function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    const path = new URL(url).pathname;
    const route = routes[path];
    return { status: 200, json: async () => route(init) };
  };
  return { impl, calls };
}

const tokenRoute = () => ({ success: true, result: { access_token: 'tok', expire_time: 7200 } });

test('sign is deterministic and upper-case hex', () => {
  const args = { accessId: 'id', secret: 's', t: '1', nonce: 'n', method: 'GET', path: '/x' };
  assert.equal(sign(args), sign(args));
  assert.match(sign(args), /^[0-9A-F]{64}$/);
  assert.notEqual(sign(args), sign({ ...args, token: 'tok' }));
});

test('getStatus fetches a token once, then signs with it', async () => {
  const { impl, calls } = fakeFetch({
    '/v1.0/token': tokenRoute,
    '/v1.0/devices/dev1/status': () => ({
      success: true,
      result: [{ code: 'switch', value: true }],
    }),
  });
  const client = createTuyaClient({ accessId: 'id', accessSecret: 's', fetchImpl: impl });
  assert.deepEqual(await client.getStatus('dev1'), { switch: true });
  await client.getStatus('dev1');
  assert.equal(calls.filter((c) => c.url.includes('/token')).length, 1);
  const statusCall = calls.find((c) => c.url.includes('/status'));
  assert.equal(statusCall.init.headers.access_token, 'tok');
  assert.equal(statusCall.init.headers.client_id, 'id');
  assert.ok(!JSON.stringify(calls).includes('"s"'), 'the secret never leaves the machine');
});

test('sendCommands posts the commands', async () => {
  const { impl, calls } = fakeFetch({
    '/v1.0/token': tokenRoute,
    '/v1.0/devices/dev1/commands': () => ({ success: true, result: true }),
  });
  const client = createTuyaClient({ accessId: 'id', accessSecret: 's', fetchImpl: impl });
  await client.sendCommands('dev1', [{ code: 'switch', value: false }]);
  const call = calls.find((c) => c.url.includes('/commands'));
  assert.equal(call.init.method, 'POST');
  assert.deepEqual(JSON.parse(call.init.body), { commands: [{ code: 'switch', value: false }] });
});

test('a refused request throws a TuyaError carrying the cloud message', async () => {
  const { impl } = fakeFetch({
    '/v1.0/token': () => ({ success: false, code: 1004, msg: 'sign invalid' }),
  });
  const client = createTuyaClient({ accessId: 'id', accessSecret: 'bad', fetchImpl: impl });
  await assert.rejects(client.checkCredentials(), (err) => {
    assert.ok(err instanceof TuyaError);
    assert.equal(err.message, 'sign invalid');
    return true;
  });
});

test('an unknown region is refused', () => {
  assert.throws(() => createTuyaClient({ accessId: 'a', accessSecret: 'b', region: 'mars' }));
});
