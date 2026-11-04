import { getBackendPort, getBackendApiUrl, type PortInfo } from './portDiscovery';

let cachedPortInfo: PortInfo | null = null;

export async function discoverBackendPort(): Promise<PortInfo> {
  if (cachedPortInfo) {
    return cachedPortInfo;
  }

  const defaultPort = getBackendPort();
  const defaultApiUrl = getBackendApiUrl();

  try {
    const response = await fetch(`${defaultApiUrl}/api/port`, {
      method: 'GET',
      signal: AbortSignal.timeout(2000),
    });

    if (response.ok) {
      const json = await response.json();
      const data = json as {
        success?: boolean;
        data?: { port?: number; url?: string; apiUrl?: string };
      };
      if (data.success === true && data.data) {
        cachedPortInfo = {
          port: data.data.port ?? defaultPort,
          url: data.data.url ?? `http://localhost:${defaultPort}`,
          apiUrl: data.data.apiUrl ?? defaultApiUrl,
        };
        return cachedPortInfo;
      }
    }
  } catch {
    // Backend might not be running yet, continue with defaults
  }

  cachedPortInfo = {
    port: defaultPort,
    url: `http://localhost:${defaultPort}`,
    apiUrl: defaultApiUrl,
  };

  return cachedPortInfo;
}

export function getApiUrl(): string {
  if (cachedPortInfo) {
    return cachedPortInfo.apiUrl;
  }
  return getBackendApiUrl();
}

export function clearPortCache(): void {
  cachedPortInfo = null;
}

export function getDiscoveredPortInfo(): PortInfo | null {
  return cachedPortInfo;
}
