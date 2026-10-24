import { gameInvites } from '@endzone/database/schema/gameInvites';
import { welcomeEmails } from '@endzone/database/schema/welcomeEmails';
import type { Database } from '@endzone/database/types';
import { asc, sql } from 'drizzle-orm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { inviteEmails } from './inviteEmails';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000ad21';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000ad22';

const fetchMock = vi.fn<typeof fetch>();

// The email service answers one id per email it was sent.
function acceptEveryBatch(): void {
  fetchMock.mockImplementation(async (_url, init) => {
    const emails = JSON.parse(String(init?.body)) as unknown[];
    const data = emails.map((_, i) => ({ id: `rs-${fetchMock.mock.calls.length}-${i}` }));
    return new Response(JSON.stringify({ data }), { status: 200 });
  });
}

function sentTo(): string[] {
  return fetchMock.mock.calls.flatMap(([, init]) =>
    (JSON.parse(String(init?.body)) as { to: string[] }[]).flatMap(({ to }) => to)
  );
}

async function invites(db: Database) {
  return db
    .select({
      email: gameInvites.email,
      invitedBy: gameInvites.invitedBy,
      revokedAt: gameInvites.revokedAt,
    })
    .from(gameInvites)
    .orderBy(asc(gameInvites.email));
}

async function emails(db: Database) {
  return db
    .select({
      to: welcomeEmails.inviteEmail,
      status: welcomeEmails.status,
      error: welcomeEmails.error,
    })
    .from(welcomeEmails)
    .orderBy(asc(welcomeEmails.inviteEmail), asc(welcomeEmails.createdAt));
}

describe('inviting from the panel', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
    await db.insert(gameInvites).values({ email: 'coach.alpha@example.com' });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('RESEND_API_KEY', 're_test');
    acceptEveryBatch();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('stores each new email as invited by the admin and sends it one welcome email', async () => {
    signInForTest(ADMIN);

    const result = await inviteEmails({
      text: 'Coach.Golf@example.com\ncoach.alpha@example.com, coach.juliet@example',
    });

    expect(result).toEqual({
      ok: true,
      data: {
        invited: ['coach.golf@example.com'],
        restored: [],
        alreadyInvited: ['coach.alpha@example.com'],
        invalid: ['coach.juliet@example'],
        failed: [],
      },
    });
    expect(await invites(db)).toEqual([
      { email: 'coach.alpha@example.com', invitedBy: null, revokedAt: null },
      { email: 'coach.golf@example.com', invitedBy: ADMIN, revokedAt: null },
    ]);
    expect(sentTo()).toEqual(['coach.golf@example.com']);
    expect(await emails(db)).toEqual([
      { to: 'coach.golf@example.com', status: 'sent', error: null },
    ]);
  });

  it('neither stores nor emails an email pasted again', async () => {
    signInForTest(ADMIN);
    await inviteEmails({ text: 'coach.golf@example.com' });

    const again = await inviteEmails({ text: 'COACH.GOLF@example.com' });

    expect(again).toMatchObject({
      ok: true,
      data: { invited: [], alreadyInvited: ['coach.golf@example.com'] },
    });
    expect(sentTo()).toEqual(['coach.golf@example.com']);
    expect(await emails(db)).toHaveLength(1);
  });

  it('emails once when two confirmations of the same email race', async () => {
    signInForTest(ADMIN);

    const results = await Promise.all([
      inviteEmails({ text: 'coach.golf@example.com' }),
      inviteEmails({ text: 'coach.golf@example.com' }),
    ]);

    expect(results.flatMap((result) => (result.ok ? result.data.invited : []))).toEqual([
      'coach.golf@example.com',
    ]);
    expect(sentTo()).toEqual(['coach.golf@example.com']);
    expect(await emails(db)).toHaveLength(1);
  });

  it('restores a revoked email and welcomes it again', async () => {
    signInForTest(ADMIN);
    await db.execute(sql`update public.game_invites set revoked_at = now()`);

    const result = await inviteEmails({ text: 'coach.alpha@example.com' });

    expect(result).toMatchObject({ ok: true, data: { restored: ['coach.alpha@example.com'] } });
    expect(await invites(db)).toEqual([
      { email: 'coach.alpha@example.com', invitedBy: ADMIN, revokedAt: null },
    ]);
    expect(sentTo()).toEqual(['coach.alpha@example.com']);
  });

  it('keeps the invite when the email service fails, marked as failed', async () => {
    signInForTest(ADMIN);
    fetchMock.mockResolvedValue(new Response('{"message":"Domain not verified"}', { status: 403 }));

    const result = await inviteEmails({ text: 'coach.golf@example.com' });

    expect(result).toMatchObject({
      ok: true,
      data: { invited: ['coach.golf@example.com'], failed: ['coach.golf@example.com'] },
    });
    expect(await emails(db)).toEqual([
      { to: 'coach.golf@example.com', status: 'failed', error: 'Domain not verified' },
    ]);
  });

  it('refuses a paste of more than 100 emails, storing nothing', async () => {
    signInForTest(ADMIN);
    const text = Array.from({ length: 101 }, (_, i) => `coach${i}@example.com`).join('\n');

    expect(await inviteEmails({ text })).toMatchObject({ ok: false, error: 'invalid_input' });
    expect(await invites(db)).toHaveLength(1);
  });

  it('does nothing for an account that is not an admin', async () => {
    signInForTest(PLAYER);

    expect(await inviteEmails({ text: 'coach.golf@example.com' })).toEqual({
      ok: false,
      error: 'not_found',
    });
    expect(await invites(db)).toHaveLength(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
