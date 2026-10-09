const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);
const HINT = 'Set the local values in .env.development.local at the repository root.';

// The repository's shared .env may point to the real project. In development the site must only
// reach the Supabase on this machine, as the backend's assertLocalServices does.
export function assertLocalSupabase(env: Record<string, string | undefined>): void {
  const value = env.NEXT_PUBLIC_SUPABASE_URL;
  if (value === undefined || value === '') {
    throw new Error(`Refusing to start: NEXT_PUBLIC_SUPABASE_URL is not set. ${HINT}`);
  }

  let host: string;
  try {
    host = new URL(value).hostname.replace(/^\[(.*)\]$/, '$1');
  } catch {
    throw new Error(`Refusing to start: NEXT_PUBLIC_SUPABASE_URL is not a valid URL. ${HINT}`);
  }

  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      `Refusing to start: NEXT_PUBLIC_SUPABASE_URL points to ${host}, not to this machine. ${HINT}`
    );
  }
}
