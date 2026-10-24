import 'server-only';

import { welcomeEmails } from '@endzone/database/schema/welcomeEmails';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';

import type { ResendEvent } from './types';

import type { WelcomeState } from '@admin/lib/types';
import { movesForward } from '@admin/lib/welcomeStatusRank';

const STATE_OF_EVENT: Record<string, WelcomeState> = {
  'email.sent': 'sent',
  'email.delivery_delayed': 'delayed',
  'email.delivered': 'delivered',
  'email.bounced': 'bounced',
  'email.complained': 'complained',
  'email.failed': 'failed',
};

export type EventOutcome = 'applied' | 'ignored' | 'unknown_welcome';

function isWelcome({ tags }: ResendEvent['data']): boolean {
  if (Array.isArray(tags))
    return tags.some(({ name, value }) => name === 'kind' && value === 'welcome');
  return tags?.kind === 'welcome';
}

/**
 * Moves the welcome email the event names to the state it reports. A welcome email whose id is not
 * stored yet is still being recorded by the send that made it, so the service is asked to retry;
 * any other email (an account email, the first wave sent by script) is not the panel's.
 */
export async function applyWelcomeEvent(db: Database, event: ResendEvent): Promise<EventOutcome> {
  const reported = STATE_OF_EVENT[event.type];
  const providerId = event.data.email_id;
  if (reported === undefined || providerId === undefined) return 'ignored';
  const [row] = await db
    .select({ id: welcomeEmails.id, status: welcomeEmails.status })
    .from(welcomeEmails)
    .where(eq(welcomeEmails.providerId, providerId));
  if (row === undefined) return isWelcome(event.data) ? 'unknown_welcome' : 'ignored';
  if (!movesForward(row.status, reported)) return 'ignored';
  await db
    .update(welcomeEmails)
    .set({ status: reported, statusAt: new Date(event.created_at) })
    .where(and(eq(welcomeEmails.id, row.id), eq(welcomeEmails.status, row.status)));
  return 'applied';
}
