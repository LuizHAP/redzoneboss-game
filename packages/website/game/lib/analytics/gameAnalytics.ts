import posthog from 'posthog-js';

export type GameEvent =
  | 'game_login'
  | 'franchise_chosen'
  | 'game_started'
  | 'game_finished'
  | 'week_advanced';

// PostHog loads only where the site's key is set; elsewhere (tests, a local stack without it)
// every call is a no-op.
export function trackGameEvent(event: GameEvent, properties?: Record<string, unknown>): void {
  if (posthog.__loaded) posthog.capture(event, properties);
}

/** The player is known by their Supabase account id, never by their email. */
export function identifyPlayer(authUserId: string): void {
  if (posthog.__loaded) posthog.identify(authUserId);
}

export function forgetPlayer(): void {
  if (posthog.__loaded) posthog.reset();
}
