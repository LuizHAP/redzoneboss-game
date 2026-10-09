function isLocalhostOrigin(origin: string): boolean {
  try {
    const hostname = new URL(origin).hostname;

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
}

export function corsOrigin(
  origin: string | undefined,
  callback: (error: Error | null, allow?: boolean) => void
): void {
  // Browsers always send an Origin on cross-origin requests; a request without one comes from a
  // health check, another server or a command-line tool.
  if (origin === undefined) {
    callback(null, true);
    return;
  }

  const allowedList = process.env.CORS_ORIGIN;
  if (allowedList !== undefined && allowedList !== '') {
    const allowedOrigins = allowedList.split(',').map((allowed) => allowed.trim());
    if (allowedOrigins.includes(origin)) {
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
}
