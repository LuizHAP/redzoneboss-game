import './config/loadEnvironmentOnImport';

import fs from 'node:fs';

import { APP_NAME, APP_VERSION } from '@endzone/shared/constants/app';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { assertLocalServices } from './config/assertLocalServices';
import { corsOrigin } from './config/corsOrigin';
import { pickServerPort } from './config/pickServerPort';
import { assertDatabaseReachable } from './db/assertDatabaseReachable';
import { initDatabase } from './db/connection';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/logger';
import routes from './routes/routes';

const app = express();
const PORT_FILE = '.endzone-port';

let SERVER_PORT = 3001;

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

// Security middleware
app.use(helmet());

app.use(
  cors({
    origin: corsOrigin,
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

  SERVER_PORT = await pickServerPort(process.env.PORT, readPortFromFile());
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
