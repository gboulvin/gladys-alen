# Alen air purifiers

Control and monitor your Alen air purifiers from Gladys, through the cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Alen** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Alen purifiers are Tuya devices, reached through the Tuya cloud:

1. Create a free project on the [Tuya IoT platform](https://iot.tuya.com) and link your Alen app account to it.
2. In the integration's **Configuration** tab, enter the project's **Access ID** and **Access Secret**, pick its **data center**, and list the **device ids** of your purifiers (comma-separated).
3. Save, then press **Test the connection**.

Optional: the refresh interval (one minute minimum) and the PM2.5 threshold of the "Air quality is poor" trigger.

## Usage

Each device id becomes a purifier in Gladys, with its **power**, **fan speed** (low, medium, high), **PM2.5** and **child lock**. Add them to your dashboards from the Discovery tab.

## Scenes and dashboards

- **Triggers**: _Air quality is poor_ (PM2.5 went above your threshold) and _Purifier unreachable_.
- **Actions**: _Set a purifier_ (power, fan speed) and _Refresh the purifiers_.
- **Widget**: _Alen purifiers_ shows the PM2.5, power and connection of each purifier, with a refresh button.

## Limits

The data point codes follow the Tuya standard for air purifiers (`switch`, `speed`, `pm25`, `child_lock`). A model reporting other codes may show missing values. Access is cloud only.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-alen/issues).
