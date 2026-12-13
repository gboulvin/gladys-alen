# Alen-Luftreiniger

Steuern und überwachen Sie Ihre Alen-Luftreiniger über die Cloud in Gladys.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Alen** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Alen-Luftreiniger sind Tuya-Geräte und werden über die Tuya-Cloud erreicht:

1. Erstellen Sie ein kostenloses Projekt auf der [Tuya-IoT-Plattform](https://iot.tuya.com) und verknüpfen Sie Ihr Konto der Alen-App.
2. Tragen Sie im Tab **Konfiguration** der Integration die **Access ID** und das **Access Secret** des Projekts ein, wählen Sie das **Rechenzentrum** und listen Sie die **Geräte-IDs** Ihrer Luftreiniger (durch Kommas getrennt) auf.
3. Speichern und dann auf **Verbindung testen** klicken.

Optional: das Aktualisierungsintervall (mindestens eine Minute) und die PM2.5-Schwelle des Auslösers „Luftqualität schlecht“.

## Verwendung

Jede Geräte-ID wird in Gladys zu einem Luftreiniger mit **Strom**, **Lüfterstufe** (niedrig, mittel, hoch), **PM2.5** und **Kindersicherung**. Fügen Sie sie über den Tab Erkennung zu Ihren Dashboards hinzu.

## Szenen und Dashboards

- **Auslöser**: _Luftqualität schlecht_ (PM2.5 über Ihrer Schwelle) und _Luftreiniger nicht erreichbar_.
- **Aktionen**: _Luftreiniger einstellen_ (Strom, Lüfterstufe) und _Luftreiniger aktualisieren_.
- **Widget**: _Alen-Luftreiniger_ zeigt PM2.5, Strom und Verbindung jedes Luftreinigers mit einer Aktualisieren-Schaltfläche.

## Einschränkungen

Die Datenpunkt-Codes folgen dem Tuya-Standard für Luftreiniger (`switch`, `speed`, `pm25`, `child_lock`). Ein Modell mit anderen Codes kann fehlende Werte zeigen. Zugriff nur über die Cloud.

## Hilfe

Fragen oder Probleme? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-alen/issues).
