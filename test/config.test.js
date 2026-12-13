import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, isConfigured, normalizeConfig, parseDeviceIds } from '../src/config.js';

test('normalizeConfig fills the defaults and types the numbers', () => {
  const cfg = normalizeConfig({ poll_frequency: '120', pm25_threshold: '50' });
  assert.equal(cfg.poll_frequency, 120);
  assert.equal(cfg.pm25_threshold, 50);
  assert.equal(cfg.region, DEFAULT_CONFIG.region);
});

test('normalizeConfig rejects an interval under one minute', () => {
  assert.equal(normalizeConfig({ poll_frequency: 5 }).poll_frequency, 300);
});

test('parseDeviceIds splits on commas, spaces and new lines, without duplicates', () => {
  assert.deepEqual(parseDeviceIds(' a1,b2\nc3 ; a1 '), ['a1', 'b2', 'c3']);
  assert.deepEqual(parseDeviceIds(undefined), []);
});

test('isConfigured needs both credentials', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ access_id: 'a', access_secret: 'b' })), true);
});
