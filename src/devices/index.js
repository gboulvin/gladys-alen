// -----------------------------------------------------------------------------
// Purifier service: everything between Gladys and the Tuya cloud.
//
// `createService` takes its collaborators (SDK instance, client factory) so the
// tests drive it with the SDK's fake Gladys and a fake Tuya client. It owns:
//   - discovery of the configured purifiers;
//   - polling, at the interval the user chose, publishing only changed states;
//   - commands (Gladys feature command, scene action);
//   - the last known snapshot of each purifier (for the widget);
//   - the scene triggers, fired on a transition and never on every poll.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { isConfigured, parseDeviceIds } from '../config.js';
import { createTuyaClient } from '../tuya.js';
import {
  CODES,
  DEVICE_TYPE,
  FEATURE,
  SPEED_LEVELS,
  buildDevice,
  commandsFromFeature,
  snapshotFromStatus,
  statesFromSnapshot,
} from './purifier.js';

const logger = createLogger({ name: 'purifiers' });

export const AIR_QUALITY_POOR_TRIGGER = 'air_quality_poor';
export const PURIFIER_UNREACHABLE_TRIGGER = 'purifier_unreachable';
// Every scene trigger the code fires: each one must be declared in the manifest.
export const SCENE_TRIGGER_KEYS = [AIR_QUALITY_POOR_TRIGGER, PURIFIER_UNREACHABLE_TRIGGER];

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;
const STATE_HEARTBEAT_MS = 30 * 60 * 1000;

export function createService(gladys, { createClient = createTuyaClient } = {}) {
  let client = null;
  let clientKey = '';
  const snapshots = new Map(); // platformId -> { ...snapshot, reachable, readAt }
  const lastReads = new Map();

  function getClient(config) {
    if (!isConfigured(config)) {
      throw new Error('Alen: fill in the Access ID and Access Secret first.');
    }
    const key = `${config.access_id}|${config.access_secret}|${config.region}`;
    if (!client || key !== clientKey) {
      client = createClient({
        accessId: config.access_id,
        accessSecret: config.access_secret,
        region: config.region,
      });
      clientKey = key;
    }
    return client;
  }

  function platformIds(config) {
    return parseDeviceIds(config.device_ids);
  }

  function resolve(config, externalId) {
    return platformIds(config).find(
      (id) => gladys.externalIds(DEVICE_TYPE, id).device === externalId,
    );
  }

  async function fireTrigger(key, data) {
    try {
      await gladys.publishSceneEvent(key, data);
    } catch (err) {
      logger.warn(`Scene trigger ${key} not published: ${err.message}`);
    }
  }

  // Read one purifier, publish what changed and fire the triggers on the edges.
  async function read(config, platformId) {
    const externalId = gladys.externalIds(DEVICE_TYPE, platformId).device;
    const previous = snapshots.get(platformId);
    let status;
    try {
      status = await getClient(config).getStatus(platformId);
    } catch (err) {
      snapshots.set(platformId, { ...previous, reachable: false, readAt: Date.now() });
      if (previous?.reachable !== false) {
        await fireTrigger(PURIFIER_UNREACHABLE_TRIGGER, { device: externalId });
      }
      throw err;
    }
    const snapshot = { ...snapshotFromStatus(status), reachable: true, readAt: Date.now() };
    snapshots.set(platformId, snapshot);
    await gladys.publishChangedStates(statesFromSnapshot(gladys, platformId, snapshot), {
      heartbeat: STATE_HEARTBEAT_MS,
    });
    const wasPoor = previous?.pm25 !== undefined && previous.pm25 > config.pm25_threshold;
    if (snapshot.pm25 !== undefined && snapshot.pm25 > config.pm25_threshold && !wasPoor) {
      await fireTrigger(AIR_QUALITY_POOR_TRIGGER, { device: externalId, pm25: snapshot.pm25 });
    }
    return snapshot;
  }

  return {
    platformIds,

    buildDiscoveredDevices(config) {
      return platformIds(config).map((id) => buildDevice(gladys, id));
    },

    /** Last known snapshot of every configured purifier. */
    overview(config) {
      return platformIds(config).map((platformId) => ({
        platformId,
        externalId: gladys.externalIds(DEVICE_TYPE, platformId).device,
        snapshot: snapshots.get(platformId),
      }));
    },

    /** Poll one device, honoring the user's interval. Resolves false when skipped. */
    async poll(device, config) {
      const platformId = resolve(config, device.external_id);
      if (!platformId) {
        return false;
      }
      const lastRead = lastReads.get(platformId);
      const now = Date.now();
      if (
        lastRead !== undefined &&
        now - lastRead < config.poll_frequency * 1000 - POLL_TOLERANCE_MS
      ) {
        return false;
      }
      lastReads.set(platformId, now);
      await read(config, platformId);
      return true;
    },

    /** Read every purifier now. Resolves how many answered. */
    async refresh(config) {
      let count = 0;
      for (const platformId of platformIds(config)) {
        try {
          await read(config, platformId);
          lastReads.set(platformId, Date.now());
          count += 1;
        } catch (err) {
          logger.warn(`Refresh of ${platformId} failed: ${err.message}`);
        }
      }
      return count;
    },

    /** A command typed in Gladys on one feature of one purifier. */
    async setValue(device, feature, value, config) {
      const platformId = resolve(config, device.external_id);
      if (!platformId) {
        throw new Error(`Unknown purifier ${device.external_id}`);
      }
      const ids = gladys.externalIds(DEVICE_TYPE, platformId);
      const featureKey = Object.values(FEATURE).find(
        (key) => ids.feature(key) === feature.external_id,
      );
      await getClient(config).sendCommands(platformId, commandsFromFeature(featureKey, value));
      await gladys.publishState(feature.external_id, value);
    },

    /** Scene action / widget: power and/or speed of one purifier by external id. */
    async apply(externalId, { power, speed }, config) {
      const platformId = resolve(config, externalId);
      if (!platformId) {
        throw new Error(`Unknown purifier ${externalId}`);
      }
      const commands = [];
      if (power !== undefined) {
        commands.push({ code: CODES.POWER, value: power });
      }
      if (speed !== undefined) {
        if (!SPEED_LEVELS[speed]) {
          throw new Error(`Unsupported fan speed ${speed}`);
        }
        commands.push({ code: CODES.SPEED, value: SPEED_LEVELS[speed] });
      }
      if (commands.length === 0) {
        return;
      }
      await getClient(config).sendCommands(platformId, commands);
      await read(config, platformId).catch((err) =>
        logger.warn(`Read-back failed: ${err.message}`),
      );
    },

    /** The "test connection" manifest action. */
    async testConnection(config) {
      await getClient(config).checkCredentials();
      const ids = platformIds(config);
      let reachable = 0;
      for (const id of ids) {
        try {
          await getClient(config).getStatus(id);
          reachable += 1;
        } catch (err) {
          logger.warn(`Purifier ${id} unreachable: ${err.message}`);
        }
      }
      return { total: ids.length, reachable };
    },
  };
}
