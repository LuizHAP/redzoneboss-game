import { createClient } from '@/lib/supabase/server';
import { hasEnvVars } from '@/lib/utils';

// Only labels the site's button: a session that fails to read counts as none, and /jogar decides.
export async function readGameSession(): Promise<boolean> {
  if (!hasEnvVars()) {
    return false;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getClaims();
    return error === null && data !== null;
  } catch {
    return false;
  }
}
