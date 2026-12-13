import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';

export const PLATFORM_ID = 'bf1234abcd5678efgh';

export const config = normalizeConfig({
  access_id: 'id',
  access_secret: 'secret',
  region: 'eu',
  device_ids: PLATFORM_ID,
  pm25_threshold: 35,
});

/** A fake Tuya client: `status` is what the cloud answers, `sent` the commands received. */
export function createFakeTuya(status = {}) {
  const fake = {
    status,
    sent: [],
    fail: false,
    client: {
      async getStatus() {
        if (fake.fail) throw new Error('offline');
        return fake.status;
      },
      async sendCommands(id, commands) {
        fake.sent.push({ id, commands });
      },
      async checkCredentials() {},
    },
  };
  return fake;
}

export function setup(status = { switch: true, speed: 'low', pm25: 10, child_lock: false }) {
  const gladys = createFakeGladys();
  const tuya = createFakeTuya(status);
  const service = createService(gladys, { createClient: () => tuya.client });
  return { gladys, tuya, service };
}
