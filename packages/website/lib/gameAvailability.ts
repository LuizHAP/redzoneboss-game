import { createApiClient } from '@/lib/supabase/api';

const CACHE_MS = 15_000;
// The proxy waits on this read before every /play request, a live snap included; a read with no
// limit held one snap 57 s in production (2026-10-22) and the game paused on its 15 s timeout.
const READ_TIMEOUT_MS = 2_000;

let cached: { open: boolean; until: number } | null = null;

async function readGameFlag(): Promise<boolean | null> {
  const started = Date.now();
  try {
    const { data, error } = await createApiClient()
      .from('feature_flags')
      .select('enabled')
      .eq('key', 'game')
      .abortSignal(AbortSignal.timeout(READ_TIMEOUT_MS))
      .maybeSingle();
    if (error !== null) {
      console.warn(
        `[game-flag] ${JSON.stringify({ ms: Date.now() - started, error: error.message })}`
      );
      return null;
    }
    return data?.enabled === true;
  } catch {
    return null;
  }
}

// Every /play request asks, so the answer is kept briefly. A flag that cannot be read keeps the
// last answer read, so a slow read never closes a game in progress, and keeps a game never read
// open closed.
export async function isGameOpen(now: number = Date.now()): Promise<boolean> {
  if (cached !== null && now < cached.until) {
    return cached.open;
  }
  const open = (await readGameFlag()) ?? cached?.open ?? false;
  cached = { open, until: now + CACHE_MS };
  return open;
}

export function forgetGameAvailability(): void {
  cached = null;
}
