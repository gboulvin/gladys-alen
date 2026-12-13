// -----------------------------------------------------------------------------
// Dashboard widget `purifier_status`: the PM2.5 of each purifier (live tiles
// following the published states), its power / connection status, and a button
// to refresh from the cloud. The content is declarative: no HTML.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE } from './devices/purifier.js';

const logger = createLogger({ name: 'widgets' });

export const PURIFIER_STATUS_WIDGET = 'purifier_status';
const ACTIONS = { REFRESH: 'refresh' };

const TEXT = {
  none: {
    en: 'No purifier configured: add the device ids in the integration settings.',
    fr: "Aucun purificateur configuré : ajoutez les identifiants dans les réglages de l'intégration.",
    de: 'Kein Luftreiniger konfiguriert: Geräte-IDs in den Einstellungen eintragen.',
    es: 'Ningún purificador configurado: añade los identificadores en los ajustes.',
  },
  on: { en: 'On', fr: 'Allumé', de: 'An', es: 'Encendido' },
  off: { en: 'Off', fr: 'Éteint', de: 'Aus', es: 'Apagado' },
  unreachable: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inalcanzable' },
  unknown: {
    en: 'Not read yet',
    fr: 'Pas encore lu',
    de: 'Noch nicht gelesen',
    es: 'Aún sin leer',
  },
  refresh: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
  refreshed: {
    en: 'Purifiers refreshed.',
    fr: 'Purificateurs actualisés.',
    de: 'Luftreiniger aktualisiert.',
    es: 'Purificadores actualizados.',
  },
};

function statusOf(snapshot) {
  if (!snapshot) {
    return { value: TEXT.unknown, color: WIDGET_COLORS.NEUTRAL };
  }
  if (!snapshot.reachable) {
    return { value: TEXT.unreachable, color: WIDGET_COLORS.DANGER };
  }
  return snapshot.power
    ? { value: TEXT.on, color: WIDGET_COLORS.SUCCESS }
    : { value: TEXT.off, color: WIDGET_COLORS.NEUTRAL };
}

export const WIDGETS = {
  [PURIFIER_STATUS_WIDGET]: {
    async get(gladys, { service, config }) {
      logger.debug(`onWidgetGet <- ${PURIFIER_STATUS_WIDGET}`);
      const purifiers = service.overview(config);
      if (purifiers.length === 0) {
        return { ttl_seconds: 300, components: [{ type: 'text', text: TEXT.none }] };
      }
      const shown = purifiers.slice(0, 10);
      return {
        ttl_seconds: 120,
        components: [
          ...shown.slice(0, 4).map(({ platformId }) => ({
            type: 'value',
            label: `PM2.5 ${platformId.slice(-6)}`,
            icon: 'wind',
            device_feature: gladys.externalIds(DEVICE_TYPE, platformId).feature(FEATURE.PM25),
          })),
          {
            type: 'status',
            items: shown.map(({ platformId, snapshot }) => ({
              label: `Alen ${platformId.slice(-6)}`,
              icon: 'power',
              ...statusOf(snapshot),
            })),
          },
          {
            type: 'button',
            label: TEXT.refresh,
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { service, actionKey, config }) {
      logger.info(`onWidgetAction <- ${PURIFIER_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await service.refresh(config);
        return TEXT.refreshed;
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (rate-limited core-side). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
