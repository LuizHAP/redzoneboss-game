import posthog from 'posthog-js';

import { isSilencedByDemo } from './demoMode';
import type { BrowserEventProperties } from './eventProperties';
import type { BrowserEventName, TrackArguments } from './types';

// PostHog loads only where the site's key is set; elsewhere (tests, a local stack without it)
// every call is a no-op.
export function trackEvent<E extends BrowserEventName>(
  event: E,
  ...[properties, options]: TrackArguments<BrowserEventProperties[E]>
): void {
  if (!posthog.__loaded || isSilencedByDemo(event)) return;
  if (options === undefined) posthog.capture(event, properties);
  // Skips PostHog's batch queue; the request still goes by keepalive fetch, not sendBeacon.
  else posthog.capture(event, properties, { send_instantly: options.sendInstantly });
}
