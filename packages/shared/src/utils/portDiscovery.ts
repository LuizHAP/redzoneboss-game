import fs from 'node:fs';
import path from 'node:path';

const PORT_FILE = '.endzone-port';
const DEFAULT_API_PORT = 3001;

export interface PortInfo {
  port: number;
  url: string;
  apiUrl: string;
}

export function readPortFromFile(): number | null {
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

export function getBackendPort(): number {
  const savedPort = readPortFromFile();
  return savedPort ?? DEFAULT_API_PORT;
}

export function getBackendUrl(): string {
  const port = getBackendPort();
  return `http://localhost:${port}`;
}

export function getBackendApiUrl(): string {
  const port = getBackendPort();
  return `http://localhost:${port}/api`;
}

export function getPortInfo(): PortInfo {
  const port = getBackendPort();
  return {
    port,
    url: `http://localhost:${port}`,
    apiUrl: `http://localhost:${port}/api`,
  };
}

export async function isBackendRunning(port?: number): Promise<boolean> {
  const checkPort = port ?? getBackendPort();
  try {
    const response = await fetch(`http://localhost:${checkPort}/api/health`, {
      method: 'GET',
      signal: AbortSignal.timeout(1000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
