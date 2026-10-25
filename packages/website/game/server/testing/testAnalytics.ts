import type { AnalyticsPerson } from '@game/server/analytics/types';

interface SentEvent {
  person: AnalyticsPerson;
  event: string;
  properties: unknown;
}

const sent: SentEvent[] = [];

/** What the server sent to PostHog during the test, in order; only the named events when given. */
export function serverEventsForTest(...events: string[]): SentEvent[] {
  return sent.filter((one) => events.length === 0 || events.includes(one.event));
}

export function forgetServerEventsForTest(): void {
  sent.length = 0;
}

export const testAnalyticsModule = {
  captureServerEvent: (person: AnalyticsPerson, event: string, properties?: unknown) => {
    sent.push({ person, event, properties });
  },
};
