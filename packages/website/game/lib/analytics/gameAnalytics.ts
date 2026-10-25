import posthog from 'posthog-js';

/** The player is known by their Supabase account id, never by their email. */
export function identifyPlayer(authUserId: string): void {
  if (posthog.__loaded) posthog.identify(authUserId);
}

export function forgetPlayer(): void {
  if (posthog.__loaded) posthog.reset();
}
