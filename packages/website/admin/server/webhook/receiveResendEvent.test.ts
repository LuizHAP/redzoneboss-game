import { createHmac } from 'node:crypto';

import { gameInvites } from '@endzone/database/schema/gameInvites';
import { welcomeEmails } from '@endzone/database/schema/welcomeEmails';
import type { Database } from '@endzone/database/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { receiveResendEvent } from './receiveResendEvent';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

const SECRET = `whsec_${Buffer.from('a test signing secret').toString('base64')}`;

function signed(event: object, options: { secret?: string; at?: number } = {}) {
  const body = JSON.stringify(event);
  const timestamp = String(options.at ?? Math.floor(Date.now() / 1000));
  const key = Buffer.from((options.secret ?? SECRET).replace('whsec_', ''), 'base64');
  const signature = createHmac('sha256', key).update(`msg_1.${timestamp}.${body}`).digest('base64');
  const headers = new Headers({
    'svix-id': 'msg_1',
    'svix-timestamp': timestamp,
    'svix-signature': `v1,${signature}`,
  });
  return [body, headers] as const;
}

function event(type: string, emailId: string, extra: object = {}) {
  return { type, created_at: '2026-10-24T12:00:00.000Z', data: { email_id: emailId, ...extra } };
}

async function statusOf(db: Database) {
  const [row] = await db.select({ status: welcomeEmails.status }).from(welcomeEmails);
  return row?.status;
}

describe("Resend's webhook", () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await db.insert(gameInvites).values({ email: 'coach.golf@example.com' });
    await db
      .insert(welcomeEmails)
      .values({ inviteEmail: 'coach.golf@example.com', providerId: 'rs-1', status: 'sent' });
    vi.stubEnv('RESEND_WEBHOOK_SECRET', SECRET);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('moves the welcome email to delivered', async () => {
    expect(await receiveResendEvent(...signed(event('email.delivered', 'rs-1')))).toBe(200);
    expect(await statusOf(db)).toBe('delivered');
  });

  it('never moves a state back, and keeps a bounce', async () => {
    await receiveResendEvent(...signed(event('email.bounced', 'rs-1')));
    await receiveResendEvent(...signed(event('email.delivered', 'rs-1')));
    await receiveResendEvent(...signed(event('email.sent', 'rs-1')));

    expect(await statusOf(db)).toBe('bounced');
  });

  it('refuses a wrong signature and an old one, changing nothing', async () => {
    const wrong = signed(event('email.delivered', 'rs-1'), {
      secret: `whsec_${Buffer.from('another secret').toString('base64')}`,
    });
    const old = signed(event('email.delivered', 'rs-1'), {
      at: Math.floor(Date.now() / 1000) - 600,
    });

    expect(await receiveResendEvent(...wrong)).toBe(401);
    expect(await receiveResendEvent(...old)).toBe(401);
    expect(await statusOf(db)).toBe('sent');
  });

  it('answers 503 until the secret is set', async () => {
    vi.stubEnv('RESEND_WEBHOOK_SECRET', '');

    expect(await receiveResendEvent(...signed(event('email.delivered', 'rs-1')))).toBe(503);
  });

  it('accepts other emails, and asks again for a welcome email not recorded yet', async () => {
    expect(await receiveResendEvent(...signed(event('email.delivered', 'account-email')))).toBe(
      200
    );
    expect(
      await receiveResendEvent(
        ...signed(event('email.delivered', 'rs-2', { tags: { kind: 'welcome' } }))
      )
    ).toBe(409);
    expect(await receiveResendEvent(...signed(event('email.opened', 'rs-1')))).toBe(200);
    expect(await statusOf(db)).toBe('sent');
  });
});
