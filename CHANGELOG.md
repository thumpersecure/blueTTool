# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog and follows Semantic Versioning.

## [Unreleased]

## [1.2.0] - 2026-12-01

### Added

- Android & cross-platform PWA manager (`js/pwa-manager.js`) with native install prompt (`beforeinstallprompt`), Screen Wake Lock toggle, App Icon Badging, offline/update banners, and `?tab=` PWA app shortcut routing
- Enhanced `manifest.json` with Android app shortcuts, `display_override`, categories, and PNG + maskable adaptive icons (`icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`, `icons/apple-touch-icon.png`)
- Smart GATT value decoder and UTF-8 text-to-hex encoder (`js/gatt-decoder.js`) with automatic decoding for Battery Level, Heart Rate, Temperature, Humidity, Tx Power, Alert Level, Appearance, Current Time, and binary integer hints
- Interactive Macro Step Builder with all 6 step types, reordering, quick presets (`Quick Light Test`, `RGB Cycle`), and Macro JSON export/import
- Live device search in Devices tab and live GATT service/characteristic search + one-tap Copy UUID/Hex + Hex/Text write format toggle in Device Detail
- Persistent GATT profile captures in `localStorage` (`bluettool_captures`) with per-capture delete
- Activity Log level filter pills (`All`, `Info`, `Success`, `Warn`, `Error`), live log search, and `.txt` export
- New 1200x630 Open Graph thumbnail (`og-image.png` and upgraded `social-preview.svg`) with full `og:*` and `twitter:*` meta tags in `index.html`
- Unit test suites for `pwa-manager.js` and `gatt-decoder.js`

### Changed

- Overhauled iOS & mobile UI ergonomics: `100dvh` dynamic viewport, fixed safe-area inset spacing, 16px touch inputs to prevent iOS auto-zoom, aligned WebKit range slider thumbs, custom `<select>` chevrons, sticky blurred Device Detail header, iOS edge-swipe-back gesture, scroll-snap tab bar, responsive mobile call cards, complete high-contrast Light Theme, and `prefers-reduced-motion` support
- Upgraded `BrowserCompat` with iOS/Android/standalone PWA detection and capability reporting
- Updated service worker (`sw.js`) cache version to `1.2.0` with `SKIP_WAITING` support and query-string navigation handling
- Updated `README.md` with v1.2.0 capabilities, OG preview banner, and expanded platform matrix

## [1.1.0] - Previous Hardening

### Added

- Production CI/CD workflows for quality, security, and release automation
- ESLint + Prettier + Vitest toolchain with coverage thresholds
- Dependabot configuration, issue templates, and PR template
- Runtime configuration module (`js/config.js`) and `.env.example`
- Governance docs: `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `LICENSE`
- Unit test suite for core logic modules (`call-history`, `macros`, `vulnerability`, `voice-commands`)
- Environment validation script (`scripts/validate-env.js`)

### Changed

- Hardened import parsing and validation in `call-history.js` and `announcements.js`
- Added CSV formula-injection protections in exports
- Added scan deduplication and hex payload limits in `bluetooth-scanner.js`
- Improved `Logger` with configurable levels and redaction helpers
- Parallelized all-device light actions in `app.js`
- Strengthened service worker caching strategy and offline fallbacks
- Updated README to production-grade documentation and onboarding flow

### Security

- Added CSP/Referrer/Permissions policy meta headers
- Added automated dependency audits and CodeQL static analysis workflow
