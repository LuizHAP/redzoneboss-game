import { spawn, ChildProcess } from 'child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'url';

import {
  app,
  BrowserWindow,
  shell,
  ipcMain,
  Menu,
  MenuItemConstructorOptions,
  Event as ElectronEvent,
  WebContents,
  Certificate,
  screen,
} from 'electron';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = process.env.NODE_ENV === 'development';
const DEV_SERVER_URL = process.env.DEV_SERVER_URL || 'http://localhost:5173';
const PORT_FILE = '.endzone-port';

interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
  isMaximized: boolean;
}

let mainWindow: BrowserWindow | null = null;
let viteServerProcess: ChildProcess | null = null;
let backendServerProcess: ChildProcess | null = null;
let serverPort: number | null = null;

const DEFAULT_WINDOW_STATE: WindowState = {
  width: 1280,
  height: 800,
  isMaximized: false,
};

function readPortFromFile(): number | null {
  try {
    const portFilePath = path.resolve(PORT_FILE);
    if (fs.existsSync(portFilePath)) {
      const content = fs.readFileSync(portFilePath, 'utf-8').trim();
      const port = Number.parseInt(content, 10);
      return Number.isNaN(port) ? null : port;
    }
  } catch {
    // Ignore errors
  }
  return null;
}

async function waitForServer(
  url: string,
  maxAttempts: number = 60,
  interval: number = 1000
): Promise<void> {
  const http = await import('http');
  const { URL } = await import('url');
  const parsedUrl = new URL(url);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await new Promise<void>((resolve, reject) => {
        const req = http.request(
          {
            hostname: parsedUrl.hostname,
            port: parsedUrl.port || 80,
            path: parsedUrl.pathname,
            method: 'GET',
            timeout: 2000,
          },
          (res) => {
            res.resume();
            resolve();
          }
        );
        req.on('error', (error) => {
          reject(error);
        });
        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Request timeout'));
        });
        req.end();
      });
      console.log(`Server is ready after ${attempt} attempt(s)`);
      return;
    } catch {
      if (attempt < maxAttempts) {
        console.log(`Waiting for server... (attempt ${attempt}/${maxAttempts})`);
        await new Promise((resolve) => setTimeout(resolve, interval));
      }
    }
  }
  throw new Error(`Server not ready after ${maxAttempts} attempts`);
}

async function getBackendPort(): Promise<number> {
  const savedPort = readPortFromFile();
  if (savedPort !== null) {
    try {
      await waitForServer(`http://localhost:${savedPort}/api/health`, 5, 500);
      return savedPort;
    } catch {
      // Server on saved port is not running, will find new port
    }
  }

  const response = await fetch('http://localhost:3001/api/port', {
    method: 'GET',
    signal: AbortSignal.timeout(2000),
  });

  if (response.ok) {
    const json = await response.json();
    const data = json as { success?: boolean; data?: { port?: number } };
    if (data.success && data.data?.port) {
      return data.data.port;
    }
  }

  return 3001;
}

async function startBackendServer(): Promise<number> {
  return new Promise((resolve, reject) => {
    const backendPath = path.join(__dirname, '..', '..', '..', 'backend');

    backendServerProcess = spawn('npm', ['run', 'dev'], {
      cwd: backendPath,
      shell: true,
      env: {
        ...process.env,
        NODE_ENV: 'development',
      },
    });

    let resolved = false;

    backendServerProcess.stdout?.on('data', (data: Buffer) => {
      const output = data.toString();
      console.log('[Backend]', output);

      if (!resolved && output.includes('Server running on')) {
        const match = output.match(/Server running on http:\/\/localhost:(\d+)/);
        if (match) {
          resolved = true;
          serverPort = Number.parseInt(match[1], 10);
          setTimeout(() => resolve(serverPort!), 1000);
        }
      }
    });

    backendServerProcess.stderr?.on('data', (data: Buffer) => {
      console.error('[Backend Error]', data.toString());
    });

    backendServerProcess.on('error', (error) => {
      console.error('Failed to start backend server:', error);
      if (!resolved) {
        resolved = true;
        reject(error);
      }
    });

    backendServerProcess.on('exit', (code) => {
      if (code !== 0 && !resolved) {
        resolved = true;
        reject(new Error(`Backend server exited with code ${code}`));
      }
    });

    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(3001);
      }
    }, 30000);
  });
}

async function stopBackendServer(): Promise<void> {
  if (backendServerProcess) {
    backendServerProcess.kill();
    backendServerProcess = null;
  }
}

function createMainWindow(): BrowserWindow {
  const windowState = loadWindowState();

  const window = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    minWidth: 800,
    minHeight: 600,
    title: 'Redzone Boss',
    icon: path.join(__dirname, '../public/icon.png'),
    backgroundColor: '#1a0a0a',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
  });

  if (windowState.isMaximized) {
    window.maximize();
  }

  window.once('ready-to-show', () => {
    window.show();
    if (isDev) {
      window.webContents.openDevTools();
    }
  });

  window.on('close', () => {
    saveWindowState(window);
  });

  window.on('closed', () => {
    mainWindow = null;
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    void shell.openExternal(url);
    return { action: 'deny' };
  });

  window.webContents.on('will-navigate', (event, url) => {
    const parsedUrl = new URL(url);
    const allowedHosts = ['localhost', '127.0.0.1'];

    if (!allowedHosts.includes(parsedUrl.hostname)) {
      event.preventDefault();
      void shell.openExternal(url);
    }
  });

  return window;
}

function loadWindowState(): WindowState {
  try {
    const userDataPath = app.getPath('userData');
    const stateFile = path.join(userDataPath, 'window-state.json');

    if (fs.existsSync(stateFile)) {
      const state = JSON.parse(fs.readFileSync(stateFile, 'utf-8')) as WindowState;

      const displays = screen.getAllDisplays();
      const isValidBounds = displays.some(
        (display: { bounds: { x: number; y: number; width: number; height: number } }) => {
          const bounds = display.bounds;
          return (
            state.x !== undefined &&
            state.y !== undefined &&
            state.x >= bounds.x - 100 &&
            state.x <= bounds.x + bounds.width &&
            state.y >= bounds.y - 100 &&
            state.y <= bounds.y + bounds.height
          );
        }
      );

      if (isValidBounds) {
        return state;
      }
    }
  } catch (error) {
    console.error('Failed to load window state:', error);
  }

  return DEFAULT_WINDOW_STATE;
}

function saveWindowState(window: BrowserWindow): void {
  try {
    const userDataPath = app.getPath('userData');
    const stateFile = path.join(userDataPath, 'window-state.json');

    const isMaximized = window.isMaximized();
    const bounds = window.getBounds();

    const state: WindowState = {
      width: isMaximized ? DEFAULT_WINDOW_STATE.width : bounds.width,
      height: isMaximized ? DEFAULT_WINDOW_STATE.height : bounds.height,
      x: isMaximized ? undefined : bounds.x,
      y: isMaximized ? undefined : bounds.y,
      isMaximized,
    };

    fs.writeFileSync(stateFile, JSON.stringify(state, null, 2));
  } catch (error) {
    console.error('Failed to save window state:', error);
  }
}

function createMenu(): void {
  const isMac = process.platform === 'darwin';

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' as const },
              { type: 'separator' as const },
              { role: 'services' as const },
              { type: 'separator' as const },
              { role: 'hide' as const },
              { role: 'hideOthers' as const },
              { role: 'unhide' as const },
              { type: 'separator' as const },
              { role: 'quit' as const },
            ],
          },
        ]
      : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'New Game',
          accelerator: 'CmdOrCtrl+N',
          click: () => {
            mainWindow?.webContents.send('menu:new-game');
          },
        },
        {
          label: 'Save Game',
          accelerator: 'CmdOrCtrl+S',
          click: () => {
            mainWindow?.webContents.send('menu:save-game');
          },
        },
        {
          label: 'Load Game',
          accelerator: 'CmdOrCtrl+O',
          click: () => {
            mainWindow?.webContents.send('menu:load-game');
          },
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        ...(isMac
          ? [
              { role: 'pasteAndMatchStyle' as const },
              { role: 'delete' as const },
              { role: 'selectAll' as const },
            ]
          : [
              { role: 'delete' as const },
              { type: 'separator' as const },
              { role: 'selectAll' as const },
            ]),
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac
          ? [
              { type: 'separator' as const },
              { role: 'front' as const },
              { type: 'separator' as const },
              { role: 'window' as const },
            ]
          : [{ role: 'close' as const }]),
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Learn More',
          click: () => {
            void shell.openExternal('https://github.com/redzone-boss/redzone-boss');
          },
        },
        {
          label: 'Report Issue',
          click: () => {
            void shell.openExternal('https://github.com/redzone-boss/redzone-boss/issues');
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

async function startViteDevServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    const frontendPath = path.join(__dirname, '..');
    let resolved = false;

    viteServerProcess = spawn('npm', ['run', 'dev'], {
      cwd: frontendPath,
      shell: true,
      env: {
        ...process.env,
        NODE_ENV: 'development',
      },
    });

    viteServerProcess.stdout?.on('data', (data: Buffer) => {
      const output = data.toString();
      console.log('[Vite]', output);

      if (
        !resolved &&
        (output.includes('ready in') ||
          output.includes('Local:') ||
          output.includes('localhost:5173'))
      ) {
        resolved = true;
        setTimeout(() => resolve(), 500);
      }
    });

    viteServerProcess.stderr?.on('data', (data: Buffer) => {
      console.error('[Vite Error]', data.toString());
    });

    viteServerProcess.on('error', (error) => {
      console.error('Failed to start Vite server:', error);
      if (!resolved) {
        resolved = true;
        reject(error);
      }
    });

    viteServerProcess.on('exit', (code) => {
      if (code !== 0) {
        console.error(`Vite server exited with code ${code}`);
      }
      viteServerProcess = null;
    });

    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject(new Error('Vite server startup timeout'));
      }
    }, 60000);
  });
}

function stopViteDevServer(): void {
  if (viteServerProcess) {
    viteServerProcess.kill();
    viteServerProcess = null;
  }
}

async function loadAppUrl(window: BrowserWindow): Promise<void> {
  if (isDev) {
    await waitForDevServer(DEV_SERVER_URL);
    await window.loadURL(DEV_SERVER_URL);
  } else {
    const indexPath = path.join(__dirname, '../dist/index.html');

    if (fs.existsSync(indexPath)) {
      await window.loadFile(indexPath);
    } else {
      throw new Error('No production build found. Run "npm run build" first.');
    }
  }
}

async function waitForDevServer(
  url: string,
  maxAttempts: number = 60,
  interval: number = 1000
): Promise<void> {
  const http = await import('http');
  const { URL } = await import('url');
  const parsedUrl = new URL(url);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await new Promise<void>((resolve, reject) => {
        const req = http.request(
          {
            hostname: parsedUrl.hostname,
            port: parsedUrl.port || 80,
            path: parsedUrl.pathname,
            method: 'GET',
            timeout: 2000,
          },
          (res) => {
            res.resume();
            resolve();
          }
        );
        req.on('error', (error) => {
          reject(error);
        });
        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Request timeout'));
        });
        req.end();
      });
      console.log(`Dev server is ready after ${attempt} attempt(s)`);
      return;
    } catch {
      if (attempt < maxAttempts) {
        console.log(`Waiting for dev server... (attempt ${attempt}/${maxAttempts})`);
        await new Promise((resolve) => setTimeout(resolve, interval));
      }
    }
  }
  throw new Error(`Dev server not ready after ${maxAttempts} attempts`);
}

function setupIpcHandlers(): void {
  ipcMain.handle('app:version', () => {
    return app.getVersion();
  });

  ipcMain.handle('app:name', () => {
    return app.getName();
  });

  ipcMain.handle('app:platform', () => {
    return process.platform;
  });

  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });

  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });

  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });

  ipcMain.handle('window:isMaximized', () => {
    return mainWindow?.isMaximized() ?? false;
  });

  ipcMain.handle('window:toggleFullscreen', () => {
    mainWindow?.setFullScreen(!mainWindow.isFullScreen());
  });

  ipcMain.handle('backend:port', async () => {
    if (serverPort) {
      return serverPort;
    }
    try {
      serverPort = await getBackendPort();
      return serverPort;
    } catch {
      return 3001;
    }
  });
}

async function initializeApp(): Promise<void> {
  app.name = 'Redzone Boss';

  setupIpcHandlers();
  createMenu();

  if (!isDev) {
    try {
      console.log('[Electron] Initializing database...');
      const { initElectronDatabase } = await import('@endzone/backend/db/electron-db-init');
      await initElectronDatabase({
        userDataPath: app.getPath('userData'),
        verbose: true,
      });
      console.log('[Electron] Database initialized successfully');
    } catch (error) {
      console.error('[Electron] Failed to initialize database:', error);
    }
  }

  mainWindow = createMainWindow();

  if (isDev) {
    try {
      console.log('Starting backend server...');
      serverPort = await startBackendServer();
      console.log(`Backend server started on port ${serverPort}`);

      console.log('Starting Vite development server...');
      await startViteDevServer();
      console.log('Vite server started successfully');
    } catch (error) {
      console.error('Failed to start servers:', error);
    }
  }

  try {
    await loadAppUrl(mainWindow);
  } catch (error) {
    console.error('Failed to load app:', error);
    app.quit();
  }
}

app
  .whenReady()
  .then(initializeApp)
  .catch((error) => {
    console.error('Failed to initialize app:', error);
    app.quit();
  });

app.on('window-all-closed', () => {
  stopViteDevServer().catch((err) => console.error('stopViteDevServer:', err));
  stopBackendServer().catch((err) => console.error('stopBackendServer:', err));
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    initializeApp().catch((error) => {
      console.error('Failed to re-initialize app on activate:', error);
    });
  }
});

app.on('before-quit', () => {
  stopViteDevServer();
  void stopBackendServer();
});

if (isDev) {
  app.on(
    'certificate-error',
    (
      event: ElectronEvent,
      _webContents: WebContents,
      url: string,
      _error: string,
      _certificate: Certificate,
      callback: (isTrusted: boolean) => void
    ) => {
      if (url.startsWith('https://localhost')) {
        event.preventDefault();
        callback(true);
      } else {
        callback(false);
      }
    }
  );
}

export { mainWindow };
