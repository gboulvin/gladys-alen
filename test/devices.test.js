import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_TYPE, FEATURE } from '../src/devices/purifier.js';
import {
  AIR_QUALITY_POOR_TRIGGER,
  PURIFIER_UNREACHABLE_TRIGGER,
  createService,
} from '../src/devices/index.js';
import { config, PLATFORM_ID, setup } from './helpers.js';

const deviceOf = (gladys) => ({ external_id: gladys.externalIds(DEVICE_TYPE, PLATFORM_ID).device });
const featureOf = (gladys, key) => ({
  external_id: gladys.externalIds(DEVICE_TYPE, PLATFORM_ID).feature(key),
});

test('one device is discovered per configured id, and Gladys accepts the payload', async () => {
  const { gladys, service } = setup();
  const devices = service.buildDiscoveredDevices({ ...config, device_ids: `${PLATFORM_ID},zz99` });
  assert.equal(devices.length, 2);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 2);
});

test('nothing is discovered without a device id', () => {
  const { service } = setup();
  assert.deepEqual(service.buildDiscoveredDevices({ ...config, device_ids: '' }), []);
});

test('every feature carries name, min, max, read_only and has_feedback', () => {
  const { service } = setup();
  for (const feature of service.buildDiscoveredDevices(config)[0].features) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.name}: ${key}`);
    }
    assert.ok(feature.min <= feature.max);
  }
});

test('the external id comes from the platform id', () => {
  const { gladys, service } = setup();
  const [device] = service.buildDiscoveredDevices(config);
  assert.equal(device.external_id, gladys.externalIds(DEVICE_TYPE, PLATFORM_ID).device);
});

test('poll publishes the states read from the cloud', async () => {
  const { gladys, service } = setup();
  assert.equal(await service.poll(deviceOf(gladys), config), true);
  const states = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id, s.state]),
  );
  assert.equal(states[featureOf(gladys, FEATURE.POWER).external_id], 1);
  assert.equal(states[featureOf(gladys, FEATURE.SPEED).external_id], 1);
  assert.equal(states[featureOf(gladys, FEATURE.PM25).external_id], 10);
  assert.equal(states[featureOf(gladys, FEATURE.CHILD_LOCK).external_id], 0);
});

test('poll honors the interval chosen by the user', async () => {
  const { gladys, service } = setup();
  assert.equal(await service.poll(deviceOf(gladys), config), true);
  assert.equal(await service.poll(deviceOf(gladys), config), false);
});

test('poll ignores a device that is not configured', async () => {
  const { gladys, service } = setup();
  const other = { external_id: gladys.externalIds(DEVICE_TYPE, 'unknown').device };
  assert.equal(await service.poll(other, config), false);
});

test('setValue sends the Tuya command then publishes the state', async () => {
  const { gladys, tuya, service } = setup();
  await service.setValue(deviceOf(gladys), featureOf(gladys, FEATURE.POWER), 0, config);
  await service.setValue(deviceOf(gladys), featureOf(gladys, FEATURE.SPEED), 3, config);
  assert.deepEqual(tuya.sent, [
    { id: PLATFORM_ID, commands: [{ code: 'switch', value: false }] },
    { id: PLATFORM_ID, commands: [{ code: 'speed', value: 'high' }] },
  ]);
  assert.equal(gladys.fake.states.length, 2);
});

test('setValue refuses an unsupported fan speed and an unknown device', async () => {
  const { gladys, service } = setup();
  await assert.rejects(
    service.setValue(deviceOf(gladys), featureOf(gladys, FEATURE.SPEED), 9, config),
    /Unsupported fan speed/,
  );
  await assert.rejects(
    service.setValue(
      { external_id: gladys.externalIds(DEVICE_TYPE, 'nope').device },
      featureOf(gladys, FEATURE.POWER),
      1,
      config,
    ),
    /Unknown purifier/,
  );
});

test('air_quality_poor fires once when PM2.5 crosses the threshold, not on every poll', async () => {
  const { gladys, tuya, service } = setup();
  await service.refresh(config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  tuya.status = { ...tuya.status, pm25: 80 };
  await service.refresh(config);
  await service.refresh(config);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, AIR_QUALITY_POOR_TRIGGER);
  assert.equal(gladys.fake.sceneEvents[0].data.pm25, 80);
  assert.equal(gladys.fake.sceneEvents[0].data.device, deviceOf(gladys).external_id);
  tuya.status = { ...tuya.status, pm25: 5 };
  await service.refresh(config);
  tuya.status = { ...tuya.status, pm25: 90 };
  await service.refresh(config);
  assert.equal(gladys.fake.sceneEvents.length, 2, 'fires again after a recovery');
});

test('purifier_unreachable fires once when the cloud stops answering', async () => {
  const { gladys, tuya, service } = setup();
  await service.refresh(config);
  tuya.fail = true;
  assert.equal(await service.refresh(config), 0);
  assert.equal(await service.refresh(config), 0);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [PURIFIER_UNREACHABLE_TRIGGER],
  );
  assert.equal(service.overview(config)[0].snapshot.reachable, false);
});

test('a failing poll rejects so Gladys sees the error', async () => {
  const { gladys, tuya, service } = setup();
  tuya.fail = true;
  await assert.rejects(service.poll(deviceOf(gladys), config), /offline/);
});

test('without credentials, commands fail with a clear message', async () => {
  const gladys = createFakeGladys();
  const service = createService(gladys);
  await assert.rejects(
    service.refresh({ ...config, access_id: '' }).then((n) => {
      assert.equal(n, 0);
      return service.apply(
        deviceOf(gladys).external_id,
        { power: true },
        { ...config, access_id: '' },
      );
    }),
    /Access ID/,
  );
});

test('testConnection counts the reachable purifiers', async () => {
  const { tuya, service } = setup();
  assert.deepEqual(await service.testConnection(config), { total: 1, reachable: 1 });
  tuya.fail = true;
  assert.deepEqual(await service.testConnection(config), { total: 1, reachable: 0 });
});
