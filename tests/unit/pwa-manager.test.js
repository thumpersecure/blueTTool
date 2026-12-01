const PwaManager = require('../../js/pwa-manager.js');

describe('PwaManager', () => {
  beforeEach(() => {
    PwaManager.resetForTests();
  });

  it('parses valid ?tab= PWA app shortcut parameters and rejects invalid tabs', () => {
    expect(PwaManager.getInitialTabFromUrl('?tab=devices')).toBe('devices');
    expect(PwaManager.getInitialTabFromUrl('?tab=TOOLS')).toBe('tools');
    expect(PwaManager.getInitialTabFromUrl('?tab=unknown')).toBeNull();
    expect(PwaManager.getInitialTabFromUrl('')).toBeNull();
  });

  it('detects standalone display mode and online status', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockReturnValue({ matches: true }),
    });
    expect(PwaManager.isStandalone()).toBe(true);
    expect(typeof PwaManager.isOnline()).toBe('boolean');

    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    expect(PwaManager.isStandalone()).toBe(false);
  });

  it('handles beforeinstallprompt, promptInstall, and appinstalled lifecycle', async () => {
    const onInstallAvailable = vi.fn();
    const onInstalled = vi.fn();
    PwaManager.init({ onInstallAvailable, onInstalled });

    expect(PwaManager.canPromptInstall()).toBe(false);
    expect(await PwaManager.promptInstall()).toEqual({ outcome: 'unavailable' });

    const evt = new Event('beforeinstallprompt');
    evt.preventDefault = vi.fn();
    evt.prompt = vi.fn(async () => {});
    evt.userChoice = Promise.resolve({ outcome: 'accepted' });
    window.dispatchEvent(evt);

    expect(evt.preventDefault).toHaveBeenCalled();
    expect(PwaManager.canPromptInstall()).toBe(true);
    expect(onInstallAvailable).toHaveBeenCalledWith(true);

    const outcome = await PwaManager.promptInstall();
    expect(outcome).toEqual({ outcome: 'accepted' });
    expect(PwaManager.canPromptInstall()).toBe(false);

    window.dispatchEvent(new Event('appinstalled'));
    expect(onInstalled).toHaveBeenCalled();
  });

  it('manages Screen Wake Lock acquisition, release, and errors gracefully', async () => {
    const onWakeLockChange = vi.fn();
    const releaseListeners = [];
    const mockSentinel = {
      released: false,
      addEventListener: vi.fn((name, cb) => {
        if (name === 'release') releaseListeners.push(cb);
      }),
      release: vi.fn(async () => {
        mockSentinel.released = true;
        releaseListeners.forEach((cb) => cb());
      }),
    };

    Object.defineProperty(navigator, 'wakeLock', {
      configurable: true,
      value: { request: vi.fn(async () => mockSentinel) },
    });

    PwaManager.init({ onWakeLockChange });
    expect(PwaManager.isWakeLockSupported()).toBe(true);

    const active = await PwaManager.setWakeLock(true);
    expect(active).toBe(true);
    expect(PwaManager.isWakeLockActive()).toBe(true);
    expect(onWakeLockChange).toHaveBeenCalledWith(true);

    const off = await PwaManager.setWakeLock(false);
    expect(off).toBe(false);
    expect(mockSentinel.release).toHaveBeenCalled();
    expect(PwaManager.isWakeLockActive()).toBe(false);

    // Handle rejection gracefully
    navigator.wakeLock.request = vi.fn(async () => {
      throw new Error('battery saver');
    });
    expect(await PwaManager.setWakeLock(true)).toBe(false);

    delete navigator.wakeLock;
    expect(PwaManager.isWakeLockSupported()).toBe(false);
  });

  it('updates and clears Android/Desktop PWA app icon badges safely', async () => {
    const setAppBadge = vi.fn(async () => {});
    const clearAppBadge = vi.fn(async () => {});
    Object.defineProperty(navigator, 'setAppBadge', { configurable: true, value: setAppBadge });
    Object.defineProperty(navigator, 'clearAppBadge', { configurable: true, value: clearAppBadge });

    expect(PwaManager.isBadgingSupported()).toBe(true);
    expect(await PwaManager.updateAppBadge(3)).toBe(true);
    expect(setAppBadge).toHaveBeenCalledWith(3);

    expect(await PwaManager.updateAppBadge(0)).toBe(true);
    expect(clearAppBadge).toHaveBeenCalled();

    delete navigator.clearAppBadge;
    expect(await PwaManager.updateAppBadge(0)).toBe(true);
    expect(setAppBadge).toHaveBeenCalledWith(0);

    delete navigator.setAppBadge;
    expect(PwaManager.isBadgingSupported()).toBe(false);
    expect(await PwaManager.updateAppBadge(2)).toBe(false);
  });

  it('tracks service worker updates and triggers SKIP_WAITING', () => {
    const onUpdateAvailable = vi.fn();
    PwaManager.init({ onUpdateAvailable });

    const waiting = { postMessage: vi.fn() };
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { controller: {}, addEventListener: vi.fn() },
    });

    const reg = {
      waiting,
      addEventListener: vi.fn(),
    };
    PwaManager.trackServiceWorkerRegistration(reg);
    expect(onUpdateAvailable).toHaveBeenCalledWith(reg);

    expect(PwaManager.applyUpdate()).toBe(true);
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: 'SKIP_WAITING' });
  });

  it('handles updatefound installing statechange and network online/offline events', () => {
    const onUpdateAvailable = vi.fn();
    const onNetworkChange = vi.fn();
    PwaManager.init({ onUpdateAvailable, onNetworkChange });

    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    expect(onNetworkChange).toHaveBeenCalledTimes(2);

    let updateFoundCb = null;
    let stateChangeCb = null;
    const installing = {
      state: 'installing',
      postMessage: vi.fn(),
      addEventListener: vi.fn((name, cb) => {
        if (name === 'statechange') stateChangeCb = cb;
      }),
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { controller: {}, addEventListener: vi.fn() },
    });
    const reg = {
      installing,
      addEventListener: vi.fn((name, cb) => {
        if (name === 'updatefound') updateFoundCb = cb;
      }),
    };
    PwaManager.trackServiceWorkerRegistration(reg);
    updateFoundCb();
    installing.state = 'installed';
    stateChangeCb();
    expect(onUpdateAvailable).toHaveBeenCalledWith(reg);
  });
});
