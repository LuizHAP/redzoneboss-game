import type { MenuItemConstructorOptions } from 'electron';
import { describe, it, expect, vi, beforeAll } from 'vitest';

/**
 * Characterization tests for the four external-link call sites in the Electron main
 * process.
 *
 * Added alongside putting `void` in front of every `shell.openExternal(...)`, and
 * turning the two Help menu handlers from `async () => { await ... }` into
 * `() => { void ... }`. Electron ignores a MenuItem click handler's return value, so
 * the observable behavior — which URL is opened, and the navigation being blocked —
 * must be identical before and after.
 *
 * main.ts has no exports and does its work from app.whenReady(), so the handlers are
 * captured through the mocked electron surface rather than imported directly.
 */

const openExternal = vi.fn(() => Promise.resolve());

let windowOpenHandler: (details: { url: string }) => { action: string };
let willNavigateHandler: (event: { preventDefault: () => void }, url: string) => void;
let menuTemplate: MenuItemConstructorOptions[] = [];

const webContents = {
  setWindowOpenHandler: vi.fn((handler: typeof windowOpenHandler) => {
    windowOpenHandler = handler;
  }),
  on: vi.fn((event: string, handler: unknown) => {
    if (event === 'will-navigate') {
      willNavigateHandler = handler as typeof willNavigateHandler;
    }
  }),
  openDevTools: vi.fn(),
  send: vi.fn(),
};

class FakeBrowserWindow {
  webContents = webContents;
  static getAllWindows = () => [];
  on = vi.fn();
  once = vi.fn();
  maximize = vi.fn();
  show = vi.fn();
  isMaximized = vi.fn(() => false);
  getBounds = vi.fn(() => ({ x: 0, y: 0, width: 1400, height: 900 }));
  loadURL = vi.fn(() => Promise.resolve());
  loadFile = vi.fn(() => Promise.resolve());
  destroy = vi.fn();
  isDestroyed = vi.fn(() => false);
}

vi.mock('electron', () => ({
  app: {
    name: '',
    whenReady: () => Promise.resolve(),
    on: vi.fn(),
    quit: vi.fn(),
    getPath: () => '/tmp/endzone-test',
    getVersion: () => '1.0.0',
    isPackaged: false,
  },
  BrowserWindow: FakeBrowserWindow,
  shell: { openExternal },
  ipcMain: { handle: vi.fn(), on: vi.fn() },
  Menu: {
    buildFromTemplate: vi.fn((template: MenuItemConstructorOptions[]) => {
      menuTemplate = template;
      return { items: template };
    }),
    setApplicationMenu: vi.fn(),
  },
  dialog: { showMessageBox: vi.fn(), showOpenDialog: vi.fn() },
  screen: {
    getPrimaryDisplay: () => ({ workAreaSize: { width: 1920, height: 1080 } }),
  },
}));

// The dev-server paths must never actually spawn anything. Something in the module
// graph imports child_process by default export, so provide both shapes.
vi.mock('child_process', () => {
  const spawn = vi.fn(() => ({ on: vi.fn(), kill: vi.fn(), unref: vi.fn() }));
  return { spawn, default: { spawn } };
});

function findMenuItem(label: string): MenuItemConstructorOptions | undefined {
  for (const top of menuTemplate) {
    const submenu = top.submenu as MenuItemConstructorOptions[] | undefined;
    const hit = submenu?.find((item) => item.label === label);
    if (hit) return hit;
  }
  return undefined;
}

beforeAll(async () => {
  await import('./main');
  // main.ts kicks its work off from app.whenReady().then(initializeApp), and
  // initializeApp awaits a dynamic import before it reaches createMainWindow. Poll
  // until the window handlers are registered rather than guessing a tick count.
  await vi.waitFor(() => {
    if (typeof windowOpenHandler !== 'function' || typeof willNavigateHandler !== 'function') {
      throw new Error('main process has not finished initializing');
    }
  });
});

describe('external links from the renderer', () => {
  it('opens window.open targets in the system browser and denies the popup', () => {
    openExternal.mockClear();

    const result = windowOpenHandler({ url: 'https://example.com/docs' });

    expect(openExternal).toHaveBeenCalledWith('https://example.com/docs');
    expect(result).toEqual({ action: 'deny' });
  });

  it('blocks navigation to an external host and hands the URL to the browser', () => {
    openExternal.mockClear();
    const event = { preventDefault: vi.fn() };

    willNavigateHandler(event, 'https://evil.example.com/phish');

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(openExternal).toHaveBeenCalledWith('https://evil.example.com/phish');
  });

  it.each(['http://localhost:5173/dashboard', 'http://127.0.0.1:3001/api'])(
    'allows in-app navigation to %s',
    (url) => {
      openExternal.mockClear();
      const event = { preventDefault: vi.fn() };

      willNavigateHandler(event, url);

      expect(event.preventDefault).not.toHaveBeenCalled();
      expect(openExternal).not.toHaveBeenCalled();
    }
  );
});

describe('help menu', () => {
  it.each([
    { label: 'Learn More', url: 'https://github.com/redzone-boss/redzone-boss' },
    { label: 'Report Issue', url: 'https://github.com/redzone-boss/redzone-boss/issues' },
  ])('$label opens $url', ({ label, url }) => {
    openExternal.mockClear();
    const item = findMenuItem(label);
    expect(item).toBeDefined();

    (item!.click as () => void)();

    expect(openExternal).toHaveBeenCalledWith(url);
  });

  // Electron ignores the return value of a MenuItem click handler. Pinning it to
  // undefined is what makes the async -> void conversion safe to assert.
  it('returns nothing from the click handler', () => {
    const item = findMenuItem('Learn More');

    expect((item!.click as () => unknown)()).toBeUndefined();
  });
});
