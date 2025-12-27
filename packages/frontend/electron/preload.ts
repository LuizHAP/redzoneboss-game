import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';

/**
 * Electron API exposed to the renderer process
 * Uses context isolation for security
 */

// Valid channels for IPC communication
const validSendChannels = [
  'menu:new-game',
  'menu:save-game',
  'menu:load-game',
] as const;

const validReceiveChannels = [
  'menu:new-game',
  'menu:save-game',
  'menu:load-game',
] as const;

const validInvokeChannels = [
  'app:version',
  'app:name',
  'app:platform',
  'window:minimize',
  'window:maximize',
  'window:close',
  'window:isMaximized',
  'window:toggleFullscreen',
] as const;

type SendChannel = (typeof validSendChannels)[number];
type ReceiveChannel = (typeof validReceiveChannels)[number];
type InvokeChannel = (typeof validInvokeChannels)[number];

export interface ElectronAPI {
  // App information
  getVersion: () => Promise<string>;
  getName: () => Promise<string>;
  getPlatform: () => Promise<NodeJS.Platform>;

  // Window controls
  minimize: () => Promise<void>;
  maximize: () => Promise<void>;
  close: () => Promise<void>;
  isMaximized: () => Promise<boolean>;
  toggleFullscreen: () => Promise<void>;

  // IPC communication
  send: (channel: SendChannel, data?: unknown) => void;
  on: (channel: ReceiveChannel, callback: (data: unknown) => void) => () => void;
  invoke: <T = unknown>(channel: InvokeChannel, data?: unknown) => Promise<T>;

  // Platform detection
  isElectron: boolean;
  platform: {
    isMac: boolean;
    isWindows: boolean;
    isLinux: boolean;
  };
}

// Expose protected methods in the main world
const electronAPI: ElectronAPI = {
  // App information
  getVersion: () => ipcRenderer.invoke('app:version'),
  getName: () => ipcRenderer.invoke('app:name'),
  getPlatform: () => ipcRenderer.invoke('app:platform'),

  // Window controls
  minimize: () => ipcRenderer.invoke('window:minimize'),
  maximize: () => ipcRenderer.invoke('window:maximize'),
  close: () => ipcRenderer.invoke('window:close'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),

  // Safe IPC send
  send: (channel: SendChannel, data?: unknown) => {
    if (validSendChannels.includes(channel)) {
      ipcRenderer.send(channel, data);
    } else {
      console.warn(`Invalid send channel: ${channel}`);
    }
  },

  // Safe IPC receive with cleanup
  on: (channel: ReceiveChannel, callback: (data: unknown) => void) => {
    if (validReceiveChannels.includes(channel)) {
      const subscription = (_event: IpcRendererEvent, ...args: unknown[]) => {
        callback(args[0]);
      };
      ipcRenderer.on(channel, subscription);

      // Return cleanup function
      return () => {
        ipcRenderer.removeListener(channel, subscription);
      };
    } else {
      console.warn(`Invalid receive channel: ${channel}`);
      return () => {};
    }
  },

  // Safe IPC invoke
  invoke: <T = unknown>(channel: InvokeChannel, data?: unknown): Promise<T> => {
    if (validInvokeChannels.includes(channel)) {
      return ipcRenderer.invoke(channel, data);
    } else {
      console.warn(`Invalid invoke channel: ${channel}`);
      return Promise.reject(new Error(`Invalid channel: ${channel}`));
    }
  },

  // Platform detection
  isElectron: true,
  platform: {
    isMac: process.platform === 'darwin',
    isWindows: process.platform === 'win32',
    isLinux: process.platform === 'linux',
  },
};

// Expose the API to the renderer process
contextBridge.exposeInMainWorld('electronAPI', electronAPI);

// Log successful preload
console.log('Electron preload script loaded successfully');

// Type declaration for window object
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
