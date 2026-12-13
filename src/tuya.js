// -----------------------------------------------------------------------------
// Minimal client of the Tuya Cloud OpenAPI (the cloud behind the Alen app).
//
// Alen purifiers are Tuya devices: the user creates a free project on the Tuya
// IoT platform, links the Alen/Smart Life account to it and gives us the
// project's Access ID / Access Secret plus the device ids. Requests are signed
// with HMAC-SHA256 as documented by Tuya. `fetch` and the clock are injected so
// the tests never touch the network. Secrets are never logged.
// -----------------------------------------------------------------------------

import { createHash, createHmac, randomUUID } from 'node:crypto';

export const REGION_ENDPOINTS = {
  eu: 'https://openapi.tuyaeu.com',
  us: 'https://openapi.tuyaus.com',
  cn: 'https://openapi.tuyacn.com',
  in: 'https://openapi.tuyain.com',
};

const EMPTY_BODY_SHA256 = createHash('sha256').update('').digest('hex');
// Renew the token a minute before it expires.
const TOKEN_MARGIN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

export class TuyaError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'TuyaError';
    this.code = code;
  }
}

export function sign({ accessId, secret, token = '', t, nonce, method, path, body = '' }) {
  const bodyHash = body ? createHash('sha256').update(body).digest('hex') : EMPTY_BODY_SHA256;
  const stringToSign = [method, bodyHash, '', path].join('\n');
  return createHmac('sha256', secret)
    .update(accessId + token + t + nonce + stringToSign)
    .digest('hex')
    .toUpperCase();
}

export function createTuyaClient({
  accessId,
  accessSecret,
  region = 'eu',
  fetchImpl = globalThis.fetch,
  now = Date.now,
}) {
  const endpoint = REGION_ENDPOINTS[region];
  if (!endpoint) {
    throw new TuyaError(`Unknown region "${region}"`);
  }
  let token = null;
  let tokenExpiresAt = 0;

  async function call(method, path, payload) {
    const isTokenCall = path.startsWith('/v1.0/token');
    if (!isTokenCall && (!token || now() >= tokenExpiresAt)) {
      await refreshToken();
    }
    const body = payload === undefined ? '' : JSON.stringify(payload);
    const t = String(now());
    const nonce = randomUUID();
    const headers = {
      client_id: accessId,
      t,
      nonce,
      sign_method: 'HMAC-SHA256',
      sign: sign({
        accessId,
        secret: accessSecret,
        token: isTokenCall ? '' : token,
        t,
        nonce,
        method,
        path,
        body,
      }),
    };
    if (!isTokenCall) {
      headers.access_token = token;
    }
    if (body) {
      headers['Content-Type'] = 'application/json';
    }
    let response;
    try {
      response = await fetchImpl(`${endpoint}${path}`, {
        method,
        headers,
        body: body || undefined,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      throw new TuyaError(`Tuya cloud unreachable: ${err.message}`);
    }
    const json = await response.json().catch(() => null);
    if (!json || json.success !== true) {
      throw new TuyaError(json?.msg ?? `Tuya cloud answered HTTP ${response.status}`, json?.code);
    }
    return json.result;
  }

  async function refreshToken() {
    const result = await call('GET', '/v1.0/token?grant_type=1');
    token = result.access_token;
    tokenExpiresAt = now() + result.expire_time * 1000 - TOKEN_MARGIN_MS;
  }

  return {
    /** Resolve the status of a device as `{ code: value }`. */
    async getStatus(deviceId) {
      const list = await call('GET', `/v1.0/devices/${encodeURIComponent(deviceId)}/status`);
      return Object.fromEntries(list.map(({ code, value }) => [code, value]));
    },
    /** Send commands `[{ code, value }]` to a device. */
    async sendCommands(deviceId, commands) {
      await call('POST', `/v1.0/devices/${encodeURIComponent(deviceId)}/commands`, { commands });
    },
    /** Check the credentials (used by the "test connection" action). */
    async checkCredentials() {
      await refreshToken();
    },
  };
}
