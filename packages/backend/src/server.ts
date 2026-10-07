import './config/loadEnvironmentOnImport';

import fs from 'node:fs';
import net from 'node:net';

import { APP_NAME, APP_VERSION } from '@endzone/shared/constants/app';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { assertLocalServices } from './config/assertLocalServices';
import { assertDatabaseReachable } from './db/assertDatabaseReachable';
import { initDatabase } from './db/connection';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/logger';
import routes from './routes/routes';

const app = express();
const DEFAULT_PORT = 3001;
const MAX_PORT_ATTEMPTS = 100;
const PORT_FILE = '.endzone-port';

let SERVER_PORT = DEFAULT_PORT;

async function isPortInUse(port: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const server = net.createServer();
    server.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        resolve(true);
      } else {
        resolve(false);
      }
    });
    server.once('listening', () => {
      server.close();
      resolve(false);
    });
    server.listen(port, '127.0.0.1');
  });
}

async function findAvailablePort(startPort: number): Promise<number> {
  for (let i = 0; i < MAX_PORT_ATTEMPTS; i++) {
    const port = startPort + i;
    const inUse = await isPortInUse(port);
    if (!inUse) {
      return port;
    }
  }
  throw new Error(
    `No available port found in range ${startPort}-${startPort + MAX_PORT_ATTEMPTS - 1}`
  );
}

function savePortToFile(port: number): void {
  try {
    fs.writeFileSync(PORT_FILE, String(port), 'utf-8');
  } catch (error) {
    console.error('Failed to save port to file:', error);
  }
}

function readPortFromFile(): number | null {
  try {
    if (fs.existsSync(PORT_FILE)) {
      const content = fs.readFileSync(PORT_FILE, 'utf-8').trim();
      const port = Number.parseInt(content, 10);
      return Number.isNaN(port) ? null : port;
    }
  } catch {
    // Ignore errors
  }
  return null;
}

function cleanupPortFile(): void {
  try {
    if (fs.existsSync(PORT_FILE)) {
      fs.unlinkSync(PORT_FILE);
    }
  } catch {
    // Ignore errors
  }
}

async function initializePort(): Promise<number> {
  const envPort = Number.parseInt(process.env.PORT || '0', 10);
  if (envPort > 0) {
    return envPort;
  }

  const savedPort = readPortFromFile();
  if (savedPort !== null) {
    const inUse = await isPortInUse(savedPort);
    if (!inUse) {
      return savedPort;
    }
  }

  const port = await findAvailablePort(DEFAULT_PORT);
  return port;
}

// Security middleware
app.use(helmet());

// CORS configuration
const isLocalhostOrigin = (origin: string | undefined): boolean => {
  if (!origin) return false;

  try {
    const url = new URL(origin);
    const hostname = url.hostname;

    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '0.0.0.0' ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('172.')
    );
  } catch {
    return false;
  }
};

const getCorsOrigin = (
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
): void => {
  if (process.env.CORS_ORIGIN) {
    const allowedOrigins = process.env.CORS_ORIGIN.split(',').map((o) => o.trim());
    if (allowedOrigins.includes(origin || '')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'), false);
    }
    return;
  }

  if (process.env.NODE_ENV === 'development') {
    if (isLocalhostOrigin(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'), false);
    }
    return;
  }

  callback(null, true);
};

app.use(
  cors({
    origin: getCorsOrigin,
    credentials: true,
  })
);

// Request logging
app.use(requestLogger);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root endpoint
app.get('/api', (_req, res) => {
  res.json({
    success: true,
    data: {
      name: APP_NAME,
      version: APP_VERSION,
      status: 'running',
      timestamp: new Date().toISOString(),
      port: SERVER_PORT,
      endpoints: {
        health: '/api/health',
        healthReady: '/api/health/ready',
        healthLive: '/api/health/live',
        port: '/api/port',
      },
    },
  });
});

// Port discovery endpoint
app.get('/api/port', (_req, res) => {
  res.json({
    success: true,
    data: {
      port: SERVER_PORT,
      url: `http://localhost:${SERVER_PORT}`,
      apiUrl: `http://localhost:${SERVER_PORT}/api`,
    },
  });
});

// API Routes
app.use('/api', routes);

// 404 handler for unknown routes
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Initialize and start server
async function startServer(): Promise<void> {
  assertLocalServices();
  const db = initDatabase();
  await assertDatabaseReachable(db, process.env.DATABASE_URL ?? '');
  console.log('[Database] Initialized successfully');

  SERVER_PORT = await initializePort();
  savePortToFile(SERVER_PORT);

  process.on('exit', cleanupPortFile);
  process.on('SIGINT', () => {
    cleanupPortFile();
    process.exit(0);
  });
  process.on('SIGTERM', () => {
    cleanupPortFile();
    process.exit(0);
  });

  app.listen(SERVER_PORT, () => {
    console.log(`\n${'='.repeat(50)}`);
    console.log(`  ${APP_NAME} Backend v${APP_VERSION}`);
    console.log(`${'='.repeat(50)}`);
    console.log(`  Server running on http://localhost:${SERVER_PORT}`);
    console.log(`  Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`${'='.repeat(50)}\n`);
  });
}

// Tests import `app` from this module (e.g. with supertest) without wanting a
// real listener — Vitest sets NODE_ENV=test automatically, and the dev backend
// is always already running on this port outside of tests, so starting a
// second listener here would collide with it.
if (process.env.NODE_ENV !== 'test') {
  startServer().catch((error) => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
}

export { app, SERVER_PORT };
