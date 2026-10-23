import { getSupabaseClient } from '@game/lib/supabase';
import { gamePaths } from '@game/navigation/gamePaths';

/**
 * Asks Supabase to email a link that opens the game's reset screen signed in. Supabase answers the
 * same whether or not the email has an account, so only a request that failed outright is an error.
 */
export async function requestPasswordReset(email: string): Promise<{ error: string | null }> {
  const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${window.location.origin}${gamePaths.resetPassword}`,
  });
  return { error: error?.message ?? null };
}

export async function setNewPassword(password: string): Promise<{ error: string | null }> {
  const { error } = await getSupabaseClient().auth.updateUser({ password });
  return { error: error?.message ?? null };
}
