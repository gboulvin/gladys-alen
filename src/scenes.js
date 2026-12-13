// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest `key` and
// registered by index.js with `gladys.onSceneAction`. Fields arrive resolved;
// the returned object holds the declared scalar outputs. Throwing fails this
// action only. Never fire a scene event as a consequence of an action.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Turn a purifier on/off and/or choose its fan speed.
  async set_purifier(service, { fields, config }) {
    logger.info(`Scene action set_purifier <- ${fields.device}`);
    const change = {};
    if (fields.power === 'on' || fields.power === 'off') {
      change.power = fields.power === 'on';
    }
    if (fields.speed !== undefined && fields.speed !== '' && fields.speed !== 'keep') {
      change.speed = { low: 1, mid: 2, high: 3 }[fields.speed];
    }
    await service.apply(fields.device, change, config);
    return { applied: true };
  },

  // Re-read every purifier from the cloud right now.
  async refresh_purifiers(service, { config }) {
    logger.info('Scene action refresh_purifiers');
    return { refreshed: await service.refresh(config) };
  },
};
