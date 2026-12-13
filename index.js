// -----------------------------------------------------------------------------
// Entry point of the Alen integration (Gladys external integration).
//
// SDK wiring only: handlers are registered BEFORE connect(); the work lives in
// src/ (Tuya cloud client, purifier service, scene actions, widget).
// The SDK reads GLADYS_HOST_API_URL, GLADYS_INTEGRATION_TOKEN and
// GLADYS_INTEGRATION_SELECTOR from the environment.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import { createService } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys);

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

// Discovery: Gladys asks for the list of devices.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(service.buildDiscoveredDevices(config));
});

// Command: the user acts on a controllable feature.
gladys.onSetValue(async (device, feature, value) => {
  logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
  await service.setValue(device, feature, value, config);
});

// Polling: Gladys polls once a minute, the service applies the user's interval.
gladys.onPoll(async (device) => {
  if (!(await service.poll(device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

// Manifest action: "Test the connection" button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  if (!isConfigured(config)) {
    return {
      en: 'Fill in the Access ID and Access Secret, save, then try again.',
      fr: "Renseignez l'Access ID et l'Access Secret, enregistrez, puis réessayez.",
      de: 'Access ID und Access Secret eintragen, speichern und erneut versuchen.',
      es: 'Introduce el Access ID y el Access Secret, guarda y vuelve a intentarlo.',
    };
  }
  try {
    const { total, reachable } = await service.testConnection(config);
    return {
      en: `Connected to the Tuya cloud. ${reachable}/${total} purifier(s) reachable.`,
      fr: `Connecté au cloud Tuya. ${reachable}/${total} purificateur(s) joignable(s).`,
      de: `Mit der Tuya-Cloud verbunden. ${reachable}/${total} Luftreiniger erreichbar.`,
      es: `Conectado a la nube de Tuya. ${reachable}/${total} purificador(es) accesible(s).`,
    };
  } catch (err) {
    logger.warn(`Connection test failed: ${err.message}`);
    return {
      en: 'Connection failed: check the credentials and the region.',
      fr: 'Échec de la connexion : vérifiez les identifiants et la région.',
      de: 'Verbindung fehlgeschlagen: Zugangsdaten und Region prüfen.',
      es: 'Conexión fallida: revisa las credenciales y la región.',
    };
  }
});

// Scene actions (manifest `scene_actions`).
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(service, { fields, config }));
}

// Dashboard widgets (manifest `widgets`).
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, service, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { service, actionKey, params, settings, config }),
  );
}

// Application-level status shown in the Configuration screen: the container
// can be RUNNING while the cloud credentials are still missing.
function reportConnectionStatus() {
  const configured = isConfigured(config);
  return gladys.setConnectionStatus(
    configured,
    configured
      ? undefined
      : {
          en: 'Fill in the Access ID and Access Secret in the configuration.',
          fr: "Renseignez l'Access ID et l'Access Secret dans la configuration.",
          de: 'Access ID und Access Secret in der Konfiguration eintragen.',
          es: 'Introduce el Access ID y el Access Secret en la configuración.',
        },
  );
}

// Configuration updated by the user.
gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await gladys.publishDiscoveredDevices(service.buildDiscoveredDevices(config));
  refreshWidgets(gladys);
  await reportConnectionStatus();
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await gladys.publishDiscoveredDevices(service.buildDiscoveredDevices(config));
    refreshWidgets(gladys);
    await reportConnectionStatus();
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys
      .setConnectionStatus(false, {
        en: 'Initialization failed, check the integration logs.',
        fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
        de: 'Initialisierung fehlgeschlagen, siehe Logs der Integration.',
        es: 'La inicialización falló, consulta los registros de la integración.',
      })
      .catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Alen integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
