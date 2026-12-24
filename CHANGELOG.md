# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-13

### Added

- First version of the Alen integration, created from the Gladys JavaScript template.
- Alen air purifiers through the Tuya cloud (Access ID / Secret, data center, device ids): power, fan speed, PM2.5 and child lock, polled at a configurable interval.
- Scene triggers _Air quality is poor_ and _Purifier unreachable_, scene actions _Set a purifier_ and _Refresh the purifiers_, and the _Alen purifiers_ dashboard widget.
- "Test the connection" action, and English, French, German and Spanish texts and documentation.

### Fixed

- Manifest: the _Access ID_ and _Device ids_ fields use the `string` type, as the store requires (`text` is not an allowed type).

### Removed

- The demo devices, weather example and sample scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-alen/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-alen/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-alen/releases/tag/v1.1.0
