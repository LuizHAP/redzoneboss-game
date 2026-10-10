import { createApiClient } from '@/lib/supabase/api';

const CACHE_MS = 15_000;

let cached: { open: boolean; until: number } | null = null;

async function readGameFlag(): Promise<boolean> {
  try {
    const { data, error } = await createApiClient()
      .from('feature_flags')
      .select('enabled')
      .eq('key', 'game')
      .maybeSingle();
    return error === null && data?.enabled === true;
  } catch {
    return false;
  }
}

// Every /jogar request asks, so the answer is kept briefly; a flag that cannot be read keeps the
// game closed.
export async function isGameOpen(now: number = Date.now()): Promise<boolean> {
  if (cached !== null && now < cached.until) {
    return cached.open;
  }
  const open = await readGameFlag();
  cached = { open, until: now + CACHE_MS };
  return open;
}

export function forgetGameAvailability(): void {
  cached = null;
}
