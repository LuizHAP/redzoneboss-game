import posthog from 'posthog-js';

import type { BrowserEventProperties } from './eventProperties';
import type { BrowserEventName, PropertiesArgument } from './types';

// PostHog loads only where the site's key is set; elsewhere (tests, a local stack without it)
// every call is a no-op.
export function trackEvent<E extends BrowserEventName>(
  event: E,
  ...[properties]: PropertiesArgument<BrowserEventProperties[E]>
): void {
  if (posthog.__loaded) posthog.capture(event, properties);
}
