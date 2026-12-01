import type { AuthError } from '@supabase/supabase-js';

import type { OAuthProvider } from './types';

import { getSupabaseClient } from '@game/lib/supabase';
import { gamePaths, isGameReturnUrl } from '@game/navigation/gamePaths';

/** Leaves for the provider's page; it comes back to the game's callback with a code. */
export async function signInWithProvider(
  provider: OAuthProvider,
  returnUrl: string | null
): Promise<{ error: AuthError | null }> {
  const back = new URLSearchParams({ provider });
  if (isGameReturnUrl(returnUrl)) back.set('returnUrl', returnUrl);
  const { error } = await getSupabaseClient().auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${window.location.origin}${gamePaths.authCallback}?${back.toString()}`,
    },
  });
  return { error };
}
