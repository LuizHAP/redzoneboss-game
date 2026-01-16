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
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// ES module equivalent of __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { spawn, ChildProcess } from 'child_process';

// Environment configuration
const isDev = process.env.NODE_ENV === 'development';
const DEV_SERVER_URL = process.env.DEV_SERVER_URL || 'http://localhost:3000';

// Window state management
interface WindowState {
  width: number;
  height: number;
  x?: number;
  y?: number;
  isMaximized: boolean;
}

let mainWindow: BrowserWindow | null = null;
let viteServerProcess: ChildProcess | null = null;

// Default window configuration
const DEFAULT_WINDOW_STATE: WindowState = {
  width: 1280,
  height: 800,
  isMaximized: false,
};

/**
 * Create the main application window
 */
function createMainWindow(): BrowserWindow {
  const windowState = loadWindowState();

  const window = new BrowserWindow({
    width: windowState.width,
    height: windowState.height,
    x: windowState.x,
    y: windowState.y,
    minWidth: 800,
    minHeight: 600,
    title: 'Endzone Simulator',
    icon: path.join(__dirname, '../public/icon.png'),
    backgroundColor: '#1a1a2e',
    show: false, // Don't show until ready
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
    },
  });

  // Restore maximized state
  if (windowState.isMaximized) {
    window.maximize();
  }

  // Show window when ready to prevent visual flash
  window.once('ready-to-show', () => {
    window.show();
    if (isDev) {
      window.webContents.openDevTools();
    }
  });

  // Save window state on close
  window.on('close', () => {
    saveWindowState(window);
  });

  // Handle window closed
  window.on('closed', () => {
    mainWindow = null;
  });

  // Handle external links
  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Prevent navigation to external URLs
  window.webContents.on('will-navigate', (event, url) => {
    const parsedUrl = new URL(url);
    const allowedHosts = ['localhost', '127.0.0.1'];

    if (!allowedHosts.includes(parsedUrl.hostname)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  return window;
}

/**
 * Load window state from storage
 */
function loadWindowState(): WindowState {
  try {
    const userDataPath = app.getPath('userData');
    const stateFile = path.join(userDataPath, 'window-state.json');

    if (fs.existsSync(stateFile)) {
      const state = JSON.parse(fs.readFileSync(stateFile, 'utf-8')) as WindowState;

      // Validate state bounds
      const displays = screen.getAllDisplays();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const isValidBounds = displays.some((display: any) => {
        const bounds = display.bounds;
        return (
          state.x !== undefined &&
          state.y !== undefined &&
          state.x >= bounds.x - 100 &&
          state.x <= bounds.x + bounds.width &&
          state.y >= bounds.y - 100 &&
          state.y <= bounds.y + bounds.height
        );
      });

      if (isValidBounds) {
        return state;
      }
    }
  } catch (error) {
    console.error('Failed to load window state:', error);
  }

  return DEFAULT_WINDOW_STATE;
}

/**
 * Save window state to storage
 */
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

/**
 * Create application menu
 */
function createMenu(): void {
  const isMac = process.platform === 'darwin';

  const template: MenuItemConstructorOptions[] = [
    // App menu (macOS only)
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
    // File menu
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
    // Edit menu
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
          : [{ role: 'delete' as const }, { type: 'separator' as const }, { role: 'selectAll' as const }]),
      ],
    },
    // View menu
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
    // Window menu
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        ...(isMac
          ? [{ type: 'separator' as const }, { role: 'front' as const }, { type: 'separator' as const }, { role: 'window' as const }]
          : [{ role: 'close' as const }]),
      ],
    },
    // Help menu
    {
      label: 'Help',
      submenu: [
        {
          label: 'Learn More',
          click: async () => {
            await shell.openExternal('https://github.com/endzone-simulator/endzone-simulator');
          },
        },
        {
          label: 'Report Issue',
          click: async () => {
            await shell.openExternal('https://github.com/endzone-simulator/endzone-simulator/issues');
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

/**
 * Start the Vite development server
 */
async function startViteDevServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    const frontendPath = path.join(__dirname, '..');
    let resolved = false;

    viteServerProcess = spawn('npm', ['run', 'dev'], {
      cwd: frontendPath,
      shell: true,
      env: {
        ...process.env,
      },
    });

    viteServerProcess.stdout?.on('data', (data: Buffer) => {
      const output = data.toString();
      console.log('[Vite]', output);

      // Check if server is ready (Vite shows these messages when started)
      if (!resolved && (output.includes('ready in') || output.includes('Local:') || output.includes('localhost:3000'))) {
        resolved = true;
        // Give a small buffer for the server to fully initialize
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

    // Timeout after 60 seconds
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        reject(new Error('Vite server startup timeout'));
      }
    }, 60000);
  });
}

/**
 * Stop the Vite development server
 */
function stopViteDevServer(): void {
  if (viteServerProcess) {
    viteServerProcess.kill();
    viteServerProcess = null;
  }
}

/**
 * Wait for the dev server to be ready by polling the URL
 */
async function waitForDevServer(url: string, maxAttempts: number = 60, interval: number = 1000): Promise<void> {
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
            // Any response (even 404) means server is up
            res.resume(); // Consume response data to free up memory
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

/**
 * Load the application URL
 */
async function loadAppUrl(window: BrowserWindow): Promise<void> {
  if (isDev) {
    // Wait for the dev server to be ready before loading
    await waitForDevServer(DEV_SERVER_URL);
    await window.loadURL(DEV_SERVER_URL);
  } else {
    // In production, load the built static files
    const indexPath = path.join(__dirname, '../dist/index.html');

    if (fs.existsSync(indexPath)) {
      await window.loadFile(indexPath);
    } else {
      throw new Error('No production build found. Run "npm run build" first.');
    }
  }
}

/**
 * Setup IPC handlers
 */
function setupIpcHandlers(): void {
  // Get app version
  ipcMain.handle('app:version', () => {
    return app.getVersion();
  });

  // Get app name
  ipcMain.handle('app:name', () => {
    return app.getName();
  });

  // Get platform
  ipcMain.handle('app:platform', () => {
    return process.platform;
  });

  // Minimize window
  ipcMain.handle('window:minimize', () => {
    mainWindow?.minimize();
  });

  // Maximize window
  ipcMain.handle('window:maximize', () => {
    if (mainWindow?.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow?.maximize();
    }
  });

  // Close window
  ipcMain.handle('window:close', () => {
    mainWindow?.close();
  });

  // Check if window is maximized
  ipcMain.handle('window:isMaximized', () => {
    return mainWindow?.isMaximized() ?? false;
  });

  // Toggle fullscreen
  ipcMain.handle('window:toggleFullscreen', () => {
    mainWindow?.setFullScreen(!mainWindow.isFullScreen());
  });
}

/**
 * Initialize the application
 */
async function initializeApp(): Promise<void> {
  // Set app name
  app.name = 'Endzone Simulator';

  // Setup IPC handlers
  setupIpcHandlers();

  // Create menu
  createMenu();

  // Initialize database (only in production)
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

  // Create main window
  mainWindow = createMainWindow();

  // Start Vite dev server in development
  if (isDev) {
    try {
      console.log('Starting Vite development server...');
      await startViteDevServer();
      console.log('Vite server started successfully');
    } catch (error) {
      console.error('Failed to start Vite server:', error);
      // Try to load anyway in case server is already running
    }
  }

  // Load the app
  try {
    await loadAppUrl(mainWindow);
  } catch (error) {
    console.error('Failed to load app:', error);
    app.quit();
  }
}

// App lifecycle events
app.whenReady().then(initializeApp).catch((error) => {
  console.error('Failed to initialize app:', error);
  app.quit();
});

app.on('window-all-closed', () => {
  stopViteDevServer();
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
});

// Note: Remote module events (remote-require, remote-get-builtin, etc.)
// are not needed in Electron 28+ as the remote module has been removed
// from core Electron. The app already uses contextIsolation and sandbox
// for security.

// Handle certificate errors in development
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
