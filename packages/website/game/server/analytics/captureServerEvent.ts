import 'server-only';

import { after } from 'next/server';
import { PostHog } from 'posthog-node';

import type { AnalyticsPerson } from './types';

import type { ServerEventProperties } from '@/lib/analytics/eventProperties';
import type { PropertiesArgument, ServerEventName } from '@/lib/analytics/types';
import { isPresent } from '@/lib/isPresent';

function personProperties(person: AnalyticsPerson): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries({
      is_admin: person.admin,
      invited: person.invited,
      team_id: person.teamId,
    }).filter(([, value]) => value !== undefined)
  );
}

/**
 * Sends an event after the response, so the player's action never waits on PostHog nor fails
 * because of it. Each call gets its own client: a serverless function may freeze once it answers.
 */
export function captureServerEvent<E extends ServerEventName>(
  person: AnalyticsPerson,
  event: E,
  ...[properties]: PropertiesArgument<ServerEventProperties[E]>
): void {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!isPresent(key)) return;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  after(async () => {
    try {
      const client = new PostHog(key, {
        host: isPresent(host) ? host : 'https://us.i.posthog.com',
        flushAt: 1,
        flushInterval: 0,
      });
      client.capture({
        distinctId: person.authUserId,
        event,
        properties: { ...properties, $set: personProperties(person) },
      });
      await client.shutdown();
    } catch (error) {
      console.error(`[analytics] ${event} was not sent:`, error);
    }
  });
}
