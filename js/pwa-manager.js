/**
 * BlueTTool - PWA Manager Module
 * Handles Android/Chrome install prompts, Screen Wake Lock, App Icon Badging,
 * online/offline connectivity state, service worker update notifications,
 * and PWA app shortcut deep links (?tab=...).
 */
const PwaManager = (() => {
  const VALID_TABS = new Set([
    'scanner',
    'devices',
    'tools',
    'replay',
    'calls',
    'advanced',
    'log',
    'settings',
  ]);

  let deferredPrompt = null;
  let wakeLockSentinel = null;
  let wakeLockDesired = false;
  let waitingWorker = null;
  let listenersBound = false;
  let callbacks = {};

  function log(level, msg) {
    if (typeof Logger !== 'undefined' && typeof Logger[level] === 'function') {
      Logger[level](msg);
    }
  }

  function isStandalone() {
    if (typeof window === 'undefined') return false;
    const displayStandalone =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches;
    const iosStandalone = typeof navigator !== 'undefined' && navigator.standalone === true;
    return !!(displayStandalone || iosStandalone);
  }

  function isOnline() {
    if (typeof navigator === 'undefined' || typeof navigator.onLine !== 'boolean') return true;
    return navigator.onLine;
  }

  function canPromptInstall() {
    return !!deferredPrompt;
  }

  async function promptInstall() {
    if (!deferredPrompt) {
      return { outcome: 'unavailable' };
    }
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      const outcome = choice?.outcome || 'dismissed';
      log('info', `PWA install prompt outcome: ${outcome}`);
      if (typeof callbacks.onInstallAvailable === 'function') {
        callbacks.onInstallAvailable(false);
      }
      return { outcome };
    } catch (err) {
      log('warn', `PWA install prompt failed: ${err?.message || 'unknown error'}`);
      return { outcome: 'error' };
    }
  }

  function isWakeLockSupported() {
    return typeof navigator !== 'undefined' && !!(navigator.wakeLock && navigator.wakeLock.request);
  }

  function isWakeLockActive() {
    return !!(wakeLockSentinel && !wakeLockSentinel.released);
  }

  async function requestWakeLockInternal() {
    if (!isWakeLockSupported()) return false;
    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      if (wakeLockSentinel && typeof wakeLockSentinel.addEventListener === 'function') {
        wakeLockSentinel.addEventListener('release', () => {
          if (typeof callbacks.onWakeLockChange === 'function') {
            callbacks.onWakeLockChange(false);
          }
        });
      }
      if (typeof callbacks.onWakeLockChange === 'function') {
        callbacks.onWakeLockChange(true);
      }
      log('info', 'Screen Wake Lock active');
      return true;
    } catch (err) {
      log('warn', `Screen Wake Lock request failed: ${err?.message || 'not allowed'}`);
      if (typeof callbacks.onWakeLockChange === 'function') {
        callbacks.onWakeLockChange(false);
      }
      return false;
    }
  }

  async function setWakeLock(enabled) {
    wakeLockDesired = !!enabled;
    if (!wakeLockDesired) {
      if (wakeLockSentinel) {
        try {
          await wakeLockSentinel.release();
        } catch (_) {
          /* already released */
        }
        wakeLockSentinel = null;
      }
      if (typeof callbacks.onWakeLockChange === 'function') {
        callbacks.onWakeLockChange(false);
      }
      log('info', 'Screen Wake Lock released');
      return false;
    }
    return requestWakeLockInternal();
  }

  function isBadgingSupported() {
    return typeof navigator !== 'undefined' && typeof navigator.setAppBadge === 'function';
  }

  async function updateAppBadge(count) {
    if (!isBadgingSupported()) return false;
    const normalized = Number.isFinite(Number(count)) ? Math.max(0, Math.floor(Number(count))) : 0;
    try {
      if (normalized > 0) {
        await navigator.setAppBadge(normalized);
      } else if (typeof navigator.clearAppBadge === 'function') {
        await navigator.clearAppBadge();
      } else {
        await navigator.setAppBadge(0);
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function getInitialTabFromUrl(search) {
    const raw =
      typeof search === 'string'
        ? search
        : typeof window !== 'undefined' && window.location
          ? window.location.search
          : '';
    if (!raw) return null;
    try {
      const params = new URLSearchParams(raw);
      const tab = String(params.get('tab') || '')
        .trim()
        .toLowerCase();
      return VALID_TABS.has(tab) ? tab : null;
    } catch (_) {
      return null;
    }
  }

  function trackServiceWorkerRegistration(registration) {
    if (!registration) return;

    if (registration.waiting && navigator.serviceWorker?.controller) {
      waitingWorker = registration.waiting;
      if (typeof callbacks.onUpdateAvailable === 'function') {
        callbacks.onUpdateAvailable(registration);
      }
    }

    if (typeof registration.addEventListener === 'function') {
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        if (!installing) return;
        installing.addEventListener('statechange', () => {
          if (installing.state === 'installed' && navigator.serviceWorker?.controller) {
            waitingWorker = installing;
            log('info', 'New BlueTTool version cached and ready');
            if (typeof callbacks.onUpdateAvailable === 'function') {
              callbacks.onUpdateAvailable(registration);
            }
          }
        });
      });
    }
  }

  function applyUpdate() {
    if (!waitingWorker) return false;
    try {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      return true;
    } catch (_) {
      return false;
    }
  }

  function init(opts = {}) {
    callbacks = opts || {};
    if (listenersBound || typeof window === 'undefined') return;
    listenersBound = true;

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event;
      log('info', 'PWA install prompt available');
      if (typeof callbacks.onInstallAvailable === 'function') {
        callbacks.onInstallAvailable(true);
      }
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      log('success', 'BlueTTool installed as PWA');
      if (typeof callbacks.onInstallAvailable === 'function') {
        callbacks.onInstallAvailable(false);
      }
      if (typeof callbacks.onInstalled === 'function') {
        callbacks.onInstalled();
      }
    });

    const handleNetworkChange = () => {
      if (typeof callbacks.onNetworkChange === 'function') {
        callbacks.onNetworkChange(isOnline());
      }
    };
    window.addEventListener('online', handleNetworkChange);
    window.addEventListener('offline', handleNetworkChange);

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && wakeLockDesired && !isWakeLockActive()) {
          requestWakeLockInternal();
        }
      });
    }

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      let reloading = false;
      navigator.serviceWorker.addEventListener?.('controllerchange', () => {
        if (reloading) return;
        reloading = true;
        if (typeof callbacks.onControllerChange === 'function') {
          callbacks.onControllerChange();
        } else {
          window.location.reload();
        }
      });
    }
  }

  function resetForTests() {
    deferredPrompt = null;
    wakeLockSentinel = null;
    wakeLockDesired = false;
    waitingWorker = null;
    callbacks = {};
  }

  return {
    init,
    isStandalone,
    isOnline,
    canPromptInstall,
    promptInstall,
    isWakeLockSupported,
    isWakeLockActive,
    setWakeLock,
    isBadgingSupported,
    updateAppBadge,
    getInitialTabFromUrl,
    trackServiceWorkerRegistration,
    applyUpdate,
    resetForTests,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PwaManager;
}
