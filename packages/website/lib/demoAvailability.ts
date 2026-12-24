import { createApiClient } from '@/lib/supabase/api';

const CACHE_MS = 15_000;
// Every demo step waits on this read, so a slow one is given up on.
const READ_TIMEOUT_MS = 2_000;

let cached: { open: boolean; until: number } | null = null;

async function readDemoFlag(): Promise<boolean | null> {
  const started = Date.now();
  try {
    const { data, error } = await createApiClient()
      .from('feature_flags')
      .select('enabled')
      .eq('key', 'demo')
      .abortSignal(AbortSignal.timeout(READ_TIMEOUT_MS))
      .maybeSingle();
    if (error !== null) {
      console.warn(
        `[demo-flag] ${JSON.stringify({ ms: Date.now() - started, error: error.message })}`
      );
      return null;
    }
    return data?.enabled === true;
  } catch {
    return null;
  }
}

// Every demo step asks, so the answer is kept briefly. A flag that cannot be read keeps the last
// answer read, so a slow read never closes a demo in progress, and keeps one never read closed.
export async function isDemoOpen(now: number = Date.now()): Promise<boolean> {
  if (cached !== null && now < cached.until) {
    return cached.open;
  }
  const open = (await readDemoFlag()) ?? cached?.open ?? false;
  cached = { open, until: now + CACHE_MS };
  return open;
}

export function forgetDemoAvailability(): void {
  cached = null;
}
