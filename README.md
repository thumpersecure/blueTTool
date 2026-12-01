# BlueTTool

![BlueTTool v1.2 PWA Preview](og-image.png)

Production-hardened Bluetooth LE scanner, GATT inspector, and testing PWA for iOS (**Bluefy**) and **Android / Desktop Chrome** (`v1.2.0`).

## Why BlueTTool

BlueTTool provides a fast, mobile-first UI for BLE scanning, smart GATT value inspection, DTMF test-tone playback, controlled replay, interactive automation macros, and guided **Agentic** discovery workflows. The app is intentionally dependency-light (vanilla HTML/CSS/JS, zero build step) to keep deployment simple, fast, and auditable.

> **Personal use only.** This tool is provided for **educational purposes**, personal device management, and authorized security testing.

## Quick start (under 1 minute)

1. Install **Bluefy** on iPhone, or open **Chrome** on Android / Desktop (117+ recommended).
2. Open: <https://thumpersecure.github.io/bluettool/>
3. On Android Chrome, tap **Install BlueTTool App** to install as a standalone PWA with home-screen shortcuts, Screen Wake Lock, and app icon badges.
4. Tap **Scan** and select a BLE device.
5. Use **Devices**, **Tools**, **Replay**, **Agent**, and **Macros** for testing workflows.

## What's new in v1.2.0

1. **Enhanced Android & Cross-Platform PWA Suite (`js/pwa-manager.js`)**
   - Native Android 1-tap install prompt (`beforeinstallprompt`) and standalone mode detection.
   - **PWA App Shortcuts** (`Scan`, `Devices`, `Tools`, `Agent`) via `?tab=` deep links.
   - **Screen Wake Lock** toggle to prevent sleep during long BLE scans and agent runs (with automatic re-acquire on visibility change).
   - **App Icon Badging** (`navigator.setAppBadge`) reflecting connected BLE device count.
   - **Offline status banner** and **Service Worker update banner** with one-tap update activation.
   - Full PNG & maskable adaptive icons (`icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`, `icons/apple-touch-icon.png`).
2. **Flawless iOS & Mobile UI/UX Polish**
   - Dynamic viewport height (`100dvh`) and refined safe-area insets for Dynamic Island, notches, and the iOS Home Indicator.
   - Zero unwanted iOS zoom on form inputs (`16px` touch input sizing), aligned WebKit range sliders, and native-looking select chevrons.
   - Sticky blurred Device Detail header, iOS left-edge swipe-back gesture, smooth scroll-snap tab bar, responsive narrow-screen call log cards, complete WCAG-friendly Light Theme, and `prefers-reduced-motion` support.
3. **Interactive Macro Builder & Live Device / GATT Search**
   - Full step builder supporting all 6 step types (`delay`, `light_flash`, `light_off`, `light_color`, `replay`, `connect_device`), step reordering, one-tap presets (`Quick Light Test`, `RGB Cycle`), and Macro JSON export/import.
   - Real-time search across discovered devices (name, ID, manufacturer, type, notes) and inside Device Detail GATT services/characteristics.
4. **Smart GATT Value Decoder, UTF-8 Write Mode, Persistent Captures & Log Filtering (`js/gatt-decoder.js`)**
   - Automatic human-readable decoding for standard Bluetooth SIG characteristics (Battery Level `%` with progress bar, Heart Rate `bpm`, Temperature `°C/°F`, Humidity `%`, Tx Power `dBm`, Alert Level, Appearance, Current Time, and binary integer hints).
   - Hex / UTF-8 Text payload format toggle when writing to characteristics, plus one-tap **Copy UUID / Copy Hex** controls.
   - Captured GATT profiles persist in `localStorage` across mobile reloads, with per-capture delete support.
   - Activity Log level filter pills (`All`, `Info`, `Success`, `Warn`, `Error`), live search, and `.txt` export.

## Core capabilities

- BLE scan/connect/enumerate (Web Bluetooth)
- Classic Bluetooth serial (Web Serial, Chrome 117+)
- Smart GATT value decoding + characteristic read/write (Hex & UTF-8 Text)/notify controls
- Persistent capture and **Replay** of GATT snapshots
- **Tools** tab for DTMF audio, smart-light controls, **Silence** operations, and interactive **Macros**
- AirDrop / Web Share sharing for audio and links
- Voice command shortcuts
- Multi-device and single-device **Agentic** discovery pipelines with vulnerability reporting
- Installable PWA with offline cache, Screen Wake Lock, App Icon Badges, and App Shortcuts

## Platform compatibility

| Feature                    | Bluefy (iOS)     | Chrome (Android PWA) | Chrome 117+ (Desktop) | Safari (iOS/macOS) |
| -------------------------- | ---------------- | -------------------- | --------------------- | ------------------ |
| BLE (Web Bluetooth)        | Yes              | Yes                  | Yes                   | No                 |
| Classic BT (Web Serial)    | No               | Limited / Device-dep | Yes                   | No                 |
| Standalone PWA & Offline   | Add to Home      | Native 1-tap Install | Native Install        | Add to Home        |
| PWA App Shortcuts & Badges | No               | Yes                  | Yes                   | Limited            |
| Screen Wake Lock           | iOS 16.4+ WebKit | Yes                  | Yes                   | Yes (16.4+)        |

See [RECOMMENDATIONS.md](RECOMMENDATIONS.md) for detailed usage guidance.

## Runtime configuration

BlueTTool supports environment-based runtime overrides through:

- `.env.example` (tooling/deployment reference)
- optional `window.__BLUETTOOL_CONFIG__` object in `index.html` hosting context

Supported values:

- `appUrl`
- `logLevel` (`debug`, `info`, `warn`, `error`)
- `enableTelemetry`
- `maxImportBytes`

## Local development

### Prerequisites

- Node.js 20+
- npm 10+

### Setup

```bash
npm ci
npm run validate:env
```

### Quality commands

```bash
npm run lint
npm run format:check
npm test
npm run security:audit
```

### Serve locally

Any static server works, for example:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Architecture

See:

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)
- [docs/ROADMAP.md](docs/ROADMAP.md)

## Security posture

- Input-size bounds on import handlers
- JSON/CSV validation hardening
- CSV export formula-injection mitigation
- CSP / referrer / permissions policy headers in app shell
- npm audit + CodeQL + Dependabot in CI

Disclosure process: [SECURITY.md](SECURITY.md)

## CI/CD and release process

- PR/push quality workflow: lint + format + tests + coverage
- Security workflow: dependency audit + CodeQL
- Automated release pipeline via semantic-release (main branch)

See `.github/workflows/`.

## Troubleshooting

### BLE scan does not open picker

- Ensure HTTPS or localhost.
- Confirm Bluetooth permission is allowed.
- On iOS, use **Bluefy** (Safari does not support Web Bluetooth).

### Classic Bluetooth button is disabled

- Expected in Bluefy/Safari.
- Use Chrome 117+ for Web Serial-based classic BT.

### Import fails

- Verify file is CSV or JSON.
- Ensure file size is below configured `maxImportBytes`.

### Audio sharing fallback happened

- If native share is unavailable, BlueTTool falls back to download/clipboard flows.

## Documentation and governance

- [CONTRIBUTING.md](CONTRIBUTING.md)
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- [SECURITY.md](SECURITY.md)
- [CHANGELOG.md](CHANGELOG.md)
- [RELEASE_NOTES_DRAFT.md](RELEASE_NOTES_DRAFT.md)

## Legal notice

Do not use BlueTTool for unauthorized access, disruption, or monitoring of devices you do not own or explicitly control. You are solely responsible for lawful use.

## License

[MIT](LICENSE)

Made by [justinhorn.pro](https://justinhorn.pro)
