const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const CHECKED = ['SUPABASE_URL', 'DATABASE_URL'] as const;
const HINT = 'Set the local value in .env.development.local.';

// The shared .env may point to the real project. Outside production and tests the backend must
// only ever talk to the Supabase on this machine.
export function assertLocalServices(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV === 'production' || env.NODE_ENV === 'test') return;

  for (const variable of CHECKED) {
    const value = env[variable];
    if (value === undefined || value === '') {
      throw new Error(`Refusing to start: ${variable} is not set. ${HINT}`);
    }

    let host: string;
    try {
      host = new URL(value).hostname.replace(/^\[(.*)\]$/, '$1');
    } catch {
      throw new Error(`Refusing to start: ${variable} is not a valid URL. ${HINT}`);
    }

    if (!LOCAL_HOSTS.has(host)) {
      throw new Error(
        `Refusing to start: ${variable} points to ${host}, not to this machine. ${HINT}`
      );
    }
  }
}
