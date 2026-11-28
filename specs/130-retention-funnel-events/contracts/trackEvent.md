# Contract: `trackEvent` sending at once on leave

File: `packages/website/lib/analytics/trackEvent.ts` (and `types.ts` for the argument type).

```ts
export interface TrackOptions {
  sendInstantly: true;
}

// types.ts: the option exists only for events that have properties.
export type TrackArguments<P> = keyof P extends never
  ? []
  : [properties: P, options?: TrackOptions];

export function trackEvent<E extends BrowserEventName>(
  event: E,
  ...[properties, options]: TrackArguments<BrowserEventProperties[E]>
): void;
```

Behaviour:

| Call                                                          | PostHog call                                                                 |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `trackEvent('live_paused')`                                   | `posthog.capture('live_paused', undefined)` (as today)                       |
| `trackEvent('live_speed_changed', { speed })`                 | `posthog.capture('live_speed_changed', { speed })` (two arguments, as today) |
| `trackEvent('session_ended', props, { sendInstantly: true })` | `posthog.capture('session_ended', props, { send_instantly: true })`          |
| any call while `posthog.__loaded` is false                    | nothing                                                                      |

- Type errors: an option on an event without properties, an option trackEvent does not have
  (such as `transport`), an option before the properties.
- `PropertiesArgument` stays exported for `captureServerEvent`, whose signature does not change.
- With `send_instantly`, posthog-js 1.320.0 skips the batch queue and sends at once by keepalive
  fetch; it ignores a `transport` option, so `sendBeacon` is not asked for (corrected after
  review, `research.md` R6).
