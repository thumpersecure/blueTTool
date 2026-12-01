/**
 * BlueTTool - Browser Compatibility Detection
 * Detects Bluefy, Chrome, and feature support for graceful degradation.
 * - BLE (Web Bluetooth): Bluefy, Chrome, WebBLE
 * - Classic BT (Web Serial): Chrome 117+ only — NOT in Bluefy/Safari
 */
const BrowserCompat = (() => {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isBluefy = /Bluefy/.test(ua);
  const isWebBLE = /WebBLE/.test(ua);
  const isChrome = /Chrome\//.test(ua) && !/(Edg|Edge)\//.test(ua);
  const isSafari = /Safari/.test(ua) && !/Chrome/.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (typeof navigator !== 'undefined' &&
      navigator.platform === 'MacIntel' &&
      Number(navigator.maxTouchPoints || 0) > 1);

  const hasWebBluetooth = typeof navigator !== 'undefined' && !!navigator.bluetooth;
  const hasWebSerial = typeof navigator !== 'undefined' && !!navigator.serial;

  function isStandalone() {
    if (typeof window === 'undefined') return false;
    const displayStandalone =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone = typeof navigator !== 'undefined' && navigator.standalone === true;
    return !!(displayStandalone || iosStandalone);
  }

  function getPlatform() {
    if (isIOS || isBluefy || isWebBLE) return 'ios';
    if (isAndroid) return 'android';
    return 'desktop';
  }

  function isBleSupported() {
    return hasWebBluetooth && (isBluefy || isWebBLE || isChrome || isAndroid);
  }

  function isClassicBtSupported() {
    return hasWebSerial; // Chrome 117+ only; Bluefy/Safari do not have Web Serial
  }

  function getBrowserName() {
    if (isBluefy) return 'Bluefy';
    if (isWebBLE) return 'WebBLE';
    if (isChrome && isAndroid) return 'Chrome (Android)';
    if (isChrome) return 'Chrome';
    if (isSafari && isIOS) return 'Safari (iOS)';
    if (isSafari) return 'Safari';
    return 'Unknown';
  }

  function getPwaCapabilities() {
    const nav = typeof navigator !== 'undefined' ? navigator : {};
    return {
      standalone: isStandalone(),
      serviceWorker: 'serviceWorker' in nav,
      wakeLock: !!(nav.wakeLock && typeof nav.wakeLock.request === 'function'),
      badging: typeof nav.setAppBadge === 'function',
      webShare: typeof nav.share === 'function',
      webShareFiles: typeof nav.canShare === 'function',
      vibration: typeof nav.vibrate === 'function',
      installPromptExpected: isAndroid && isChrome && !isStandalone(),
    };
  }

  function getFeatureMatrix() {
    const pwa = getPwaCapabilities();
    return {
      ble: {
        supported: isBleSupported(),
        detail: isBluefy
          ? 'BLE works in Bluefy on iOS'
          : isChrome
            ? 'BLE works on Android/Desktop'
            : isSafari
              ? 'Safari has no Web Bluetooth — use Bluefy'
              : 'Use Bluefy (iOS) or Chrome (Android/Desktop)',
      },
      classicBt: {
        supported: isClassicBtSupported(),
        detail: hasWebSerial
          ? 'Classic BT (RFCOMM/SPP) via Web Serial'
          : 'Classic BT requires Chrome 117+ — not in Bluefy/Safari',
      },
      pwa: {
        supported: pwa.serviceWorker,
        detail: pwa.standalone
          ? 'Running as installed PWA'
          : isAndroid
            ? 'Installable Android PWA with shortcuts, Wake Lock & badges'
            : isIOS
              ? 'Add to Home Screen via Share menu'
              : 'Installable PWA with offline cache',
      },
      wakeLock: {
        supported: pwa.wakeLock,
        detail: pwa.wakeLock
          ? 'Screen Wake Lock available for long scans'
          : 'Not supported in this browser',
      },
      badging: {
        supported: pwa.badging,
        detail: pwa.badging
          ? 'App Icon Badge supported for connected devices'
          : 'Not supported in this browser',
      },
    };
  }

  return {
    isBluefy,
    isChrome,
    isSafari,
    isWebBLE,
    isAndroid,
    isIOS,
    hasWebBluetooth,
    hasWebSerial,
    isStandalone,
    getPlatform,
    isBleSupported,
    isClassicBtSupported,
    getBrowserName,
    getPwaCapabilities,
    getFeatureMatrix,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = BrowserCompat;
}
