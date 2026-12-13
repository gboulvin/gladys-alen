// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Normalized here so the rest of the code never meets
// `undefined` or a number typed as a string.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  access_id: '',
  access_secret: '',
  region: 'eu', // 'eu' | 'us' | 'cn' | 'in'
  device_ids: '',
  // Seconds between two reads of a purifier. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createService).
  poll_frequency: 300,
  // PM2.5 (µg/m³) above which the `air_quality_poor` scene trigger fires.
  pm25_threshold: 35,
};

// Tuya device ids are lowercase alphanumeric strings; the user may separate
// them with commas, spaces or new lines.
export function parseDeviceIds(raw) {
  return [
    ...new Set(
      String(raw ?? '')
        .split(/[\s,;]+/)
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ];
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const poll = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  const threshold = Number(raw.pm25_threshold ?? DEFAULT_CONFIG.pm25_threshold);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    access_id: String(raw.access_id ?? '').trim(),
    access_secret: String(raw.access_secret ?? '').trim(),
    region: String(raw.region ?? DEFAULT_CONFIG.region),
    device_ids: parseDeviceIds(raw.device_ids).join(','),
    poll_frequency: Number.isFinite(poll) && poll >= 60 ? poll : DEFAULT_CONFIG.poll_frequency,
    pm25_threshold:
      Number.isFinite(threshold) && threshold > 0 ? threshold : DEFAULT_CONFIG.pm25_threshold,
  };
}

export function isConfigured(config) {
  return Boolean(config.access_id && config.access_secret);
}
