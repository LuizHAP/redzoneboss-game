import { useCallback, useEffect, useState } from 'react';

/**
 * Electron API interface matching the preload script
 */
interface ElectronAPI {
  getVersion: () => Promise<string>;
  getName: () => Promise<string>;
  getPlatform: () => Promise<NodeJS.Platform>;
  minimize: () => Promise<void>;
  maximize: () => Promise<void>;
  close: () => Promise<void>;
  isMaximized: () => Promise<boolean>;
  toggleFullscreen: () => Promise<void>;
  send: (channel: string, data?: unknown) => void;
  on: (channel: string, callback: (data: unknown) => void) => () => void;
  invoke: <T = unknown>(channel: string, data?: unknown) => Promise<T>;
  isElectron: boolean;
  platform: {
    isMac: boolean;
    isWindows: boolean;
    isLinux: boolean;
  };
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

/**
 * Hook to check if running in Electron environment
 */
export function useIsElectron(): boolean {
  const [isElectron, setIsElectron] = useState(false);

  useEffect(() => {
    setIsElectron(typeof window !== 'undefined' && !!window.electronAPI?.isElectron);
  }, []);

  return isElectron;
}

/**
 * Hook to access Electron API safely
 */
export function useElectronAPI(): ElectronAPI | null {
  const [api, setApi] = useState<ElectronAPI | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.electronAPI) {
      setApi(window.electronAPI);
    }
  }, []);

  return api;
}

/**
 * Hook for window controls
 */
export function useWindowControls() {
  const api = useElectronAPI();
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    if (api) {
      api
        .isMaximized()
        .then(setIsMaximized)
        .catch(() => setIsMaximized(false));
    }
  }, [api]);

  const minimize = useCallback(async () => {
    if (api) {
      await api.minimize();
    }
  }, [api]);

  const maximize = useCallback(async () => {
    if (api) {
      await api.maximize();
      const maximized = await api.isMaximized();
      setIsMaximized(maximized);
    }
  }, [api]);

  const close = useCallback(async () => {
    if (api) {
      await api.close();
    }
  }, [api]);

  const toggleFullscreen = useCallback(async () => {
    if (api) {
      await api.toggleFullscreen();
    }
  }, [api]);

  return {
    minimize,
    maximize,
    close,
    toggleFullscreen,
    isMaximized,
    isAvailable: !!api,
  };
}

/**
 * Hook for app information
 */
export function useAppInfo() {
  const api = useElectronAPI();
  const [appInfo, setAppInfo] = useState<{
    name: string;
    version: string;
    platform: NodeJS.Platform | null;
  }>({
    name: '',
    version: '',
    platform: null,
  });

  useEffect(() => {
    async function fetchInfo() {
      if (api) {
        const [name, version, platform] = await Promise.all([
          api.getName(),
          api.getVersion(),
          api.getPlatform(),
        ]);
        setAppInfo({ name, version, platform });
      }
    }
    fetchInfo().catch(() => {
      /* ignore */
    });
  }, [api]);

  return {
    ...appInfo,
    isElectron: !!api,
  };
}

/**
 * Hook for platform detection
 */
export function usePlatform() {
  const api = useElectronAPI();

  if (!api) {
    // Fallback for browser environment
    return {
      isMac: typeof navigator !== 'undefined' && /Mac/.test(navigator.platform),
      isWindows: typeof navigator !== 'undefined' && /Win/.test(navigator.platform),
      isLinux: typeof navigator !== 'undefined' && /Linux/.test(navigator.platform),
      isElectron: false,
    };
  }

  return {
    ...api.platform,
    isElectron: true,
  };
}

/**
 * Hook for IPC communication
 */
export function useIpc() {
  const api = useElectronAPI();

  const send = useCallback(
    (channel: string, data?: unknown) => {
      if (api) {
        api.send(channel, data);
      }
    },
    [api]
  );

  const on = useCallback(
    (channel: string, callback: (data: unknown) => void) => {
      if (api) {
        return api.on(channel, callback);
      }
      return () => {};
    },
    [api]
  );

  const invoke = useCallback(
    async <T = unknown>(channel: string, data?: unknown): Promise<T | null> => {
      if (api) {
        return api.invoke<T>(channel, data);
      }
      return null;
    },
    [api]
  );

  return { send, on, invoke, isAvailable: !!api };
}

/**
 * Hook for listening to menu events
 */
export function useMenuEvents(handlers: {
  onNewGame?: () => void;
  onSaveGame?: () => void;
  onLoadGame?: () => void;
}) {
  const api = useElectronAPI();

  useEffect(() => {
    if (!api) return;

    const cleanups: (() => void)[] = [];

    if (handlers.onNewGame) {
      cleanups.push(api.on('menu:new-game', handlers.onNewGame));
    }
    if (handlers.onSaveGame) {
      cleanups.push(api.on('menu:save-game', handlers.onSaveGame));
    }
    if (handlers.onLoadGame) {
      cleanups.push(api.on('menu:load-game', handlers.onLoadGame));
    }

    return () => {
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [api, handlers]);
}

export default useElectronAPI;
