import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { PURIFIER_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { config, setup } from './helpers.js';

const widget = WIDGETS[PURIFIER_STATUS_WIDGET];
const getContent = (ctx, cfg = config) =>
  widget.get(ctx.gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    service: ctx.service,
    config: cfg,
  });

test('the content is valid before any read, and after one', async () => {
  const ctx = setup();
  assert.deepEqual(validateWidgetContent(await getContent(ctx)), []);
  await ctx.service.refresh(config);
  const content = await getContent(ctx);
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'success');
});

test('an unreachable purifier shows as a danger row', async () => {
  const ctx = setup();
  ctx.tuya.fail = true;
  await ctx.service.refresh(config);
  const status = (await getContent(ctx)).components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'danger');
});

test('without a purifier the widget explains what to do', async () => {
  const ctx = setup();
  const content = await getContent(ctx, { ...config, device_ids: '' });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('live tiles reference features the integration publishes', async () => {
  const ctx = setup();
  const ids = new Set(
    ctx.service.buildDiscoveredDevices(config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(ctx)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('every button action is handled and answers a short toast', async () => {
  const ctx = setup();
  const buttons = (await getContent(ctx)).components.filter((c) => c.type === 'button');
  for (const { action } of buttons) {
    const message = await widget.action(ctx.gladys, {
      service: ctx.service,
      actionKey: action.key,
      params: {},
      settings: {},
      config,
    });
    assert.ok(message.en && message.en.length <= 200);
  }
});

test('an unknown widget action fails', async () => {
  const ctx = setup();
  await assert.rejects(
    widget.action(ctx.gladys, { service: ctx.service, actionKey: 'x', params: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const { gladys } = setup();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
