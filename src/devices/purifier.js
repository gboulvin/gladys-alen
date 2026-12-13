// -----------------------------------------------------------------------------
// Device type: ALEN PURIFIER.
//
// One Gladys device per Tuya device id configured by the user. The id given by
// the platform is the stable external id (never a label).
//
// The data point codes below follow the Tuya standard for air purifiers; they
// are the one place to adjust if a model reports other codes.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'purifier';

// Tuya data point codes.
export const CODES = {
  POWER: 'switch',
  SPEED: 'speed',
  PM25: 'pm25',
  CHILD_LOCK: 'child_lock',
};

// Feature keys (part of the external ids: never rename them).
export const FEATURE = {
  POWER: 'power',
  SPEED: 'speed',
  PM25: 'pm25',
  CHILD_LOCK: 'child-lock',
};

// Fan speed levels exposed in Gladys <-> Tuya `speed` enum values.
export const SPEED_LEVELS = { 1: 'low', 2: 'mid', 3: 'high' };
export const SPEED_BY_NAME = { low: 1, mid: 2, high: 3 };

export function buildDevice(gladys, platformId) {
  const ids = gladys.externalIds(DEVICE_TYPE, platformId);
  return {
    name: `Alen purifier ${platformId.slice(-6)}`,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      {
        name: 'Power',
        external_id: ids.feature(FEATURE.POWER),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
      {
        name: 'Fan speed',
        external_id: ids.feature(FEATURE.SPEED),
        category: DEVICE_FEATURE_CATEGORIES.FAN,
        type: DEVICE_FEATURE_TYPES.FAN.SPEED,
        min: 1,
        max: 3,
        read_only: false,
        has_feedback: true,
        keep_history: true,
      },
      {
        name: 'PM2.5',
        external_id: ids.feature(FEATURE.PM25),
        category: DEVICE_FEATURE_CATEGORIES.PM25_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
        unit: DEVICE_FEATURE_UNITS.MICROGRAM_PER_CUBIC_METER,
        min: 0,
        max: 999,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      },
      {
        name: 'Child lock',
        external_id: ids.feature(FEATURE.CHILD_LOCK),
        category: DEVICE_FEATURE_CATEGORIES.CHILD_LOCK,
        type: DEVICE_FEATURE_TYPES.CHILD_LOCK.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      },
    ],
  };
}

/**
 * Translate a Tuya status (`{ code: value }`) into the neutral snapshot the
 * rest of the code uses. A missing code stays `undefined`.
 */
export function snapshotFromStatus(status) {
  return {
    power: typeof status[CODES.POWER] === 'boolean' ? status[CODES.POWER] : undefined,
    speed: SPEED_BY_NAME[status[CODES.SPEED]],
    pm25: Number.isFinite(status[CODES.PM25]) ? status[CODES.PM25] : undefined,
    childLock: typeof status[CODES.CHILD_LOCK] === 'boolean' ? status[CODES.CHILD_LOCK] : undefined,
  };
}

/** The states to publish for a snapshot (only the values the device reported). */
export function statesFromSnapshot(gladys, platformId, snapshot) {
  const ids = gladys.externalIds(DEVICE_TYPE, platformId);
  const entries = [
    [FEATURE.POWER, snapshot.power === undefined ? undefined : Number(snapshot.power)],
    [FEATURE.SPEED, snapshot.speed],
    [FEATURE.PM25, snapshot.pm25],
    [FEATURE.CHILD_LOCK, snapshot.childLock === undefined ? undefined : Number(snapshot.childLock)],
  ];
  return entries
    .filter(([, state]) => state !== undefined)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}

/** The Tuya commands matching a Gladys feature command. */
export function commandsFromFeature(featureKey, value) {
  switch (featureKey) {
    case FEATURE.POWER:
      return [{ code: CODES.POWER, value: value === 1 }];
    case FEATURE.SPEED: {
      const name = SPEED_LEVELS[Math.round(value)];
      if (!name) {
        throw new Error(`Unsupported fan speed ${value}`);
      }
      return [{ code: CODES.SPEED, value: name }];
    }
    case FEATURE.CHILD_LOCK:
      return [{ code: CODES.CHILD_LOCK, value: value === 1 }];
    default:
      throw new Error(`Feature ${featureKey} is read-only`);
  }
}
