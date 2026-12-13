import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { DEVICE_TYPE } from '../src/devices/purifier.js';
import { config, PLATFORM_ID, setup } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declaredOutputs = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

test('set_purifier applies power and speed, and returns the declared outputs', async () => {
  const { gladys, tuya, service } = setup();
  const device = gladys.externalIds(DEVICE_TYPE, PLATFORM_ID).device;
  const outputs = await SCENE_ACTIONS.set_purifier(service, {
    fields: { device, power: 'on', speed: 'high' },
    config,
  });
  assert.deepEqual(outputs, { applied: true });
  assert.deepEqual(tuya.sent[0].commands, [
    { code: 'switch', value: true },
    { code: 'speed', value: 'high' },
  ]);
  for (const key of Object.keys(outputs)) assert.ok(declaredOutputs('set_purifier').includes(key));
});

test('set_purifier leaves untouched what is set to "keep"', async () => {
  const { gladys, tuya, service } = setup();
  const device = gladys.externalIds(DEVICE_TYPE, PLATFORM_ID).device;
  await SCENE_ACTIONS.set_purifier(service, {
    fields: { device, power: 'keep', speed: 'low' },
    config,
  });
  assert.deepEqual(tuya.sent[0].commands, [{ code: 'speed', value: 'low' }]);
});

test('set_purifier fails for an unknown purifier', async () => {
  const { gladys, service } = setup();
  const device = gladys.externalIds(DEVICE_TYPE, 'nope').device;
  await assert.rejects(
    SCENE_ACTIONS.set_purifier(service, { fields: { device, power: 'on' }, config }),
    /Unknown purifier/,
  );
});

test('refresh_purifiers reads every purifier', async () => {
  const { service } = setup();
  const outputs = await SCENE_ACTIONS.refresh_purifiers(service, { config });
  assert.deepEqual(outputs, { refreshed: 1 });
  assert.ok(declaredOutputs('refresh_purifiers').includes('refreshed'));
});

test('trigger data only carries declared keys', async () => {
  const { gladys, tuya, service } = setup({ switch: true, pm25: 80 });
  await service.refresh(config);
  const [{ key, data }] = gladys.fake.sceneEvents;
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const k of Object.keys(data)) assert.ok(declared.includes(k), `${k} is not declared`);
  assert.ok(tuya);
});
