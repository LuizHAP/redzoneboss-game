import { gameInvites } from '@endzone/database/schema/gameInvites';
import { games } from '@endzone/database/schema/games';
import { teams } from '@endzone/database/schema/teams';
import { users } from '@endzone/database/schema/users';
import { welcomeEmails } from '@endzone/database/schema/welcomeEmails';
import type { Database } from '@endzone/database/types';
import { eq, inArray, sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { listInvites } from './listInvites';

import { inviteTotals } from '@admin/lib/inviteTotals';
import type { InviteRow } from '@admin/lib/types';
import { adminForTest } from '@admin/server/testing/adminForTest';
import { careerForTest } from '@game/server/testing/careerForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { teamGameForTest } from '@game/server/testing/teamGameForTest';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000ad41';
const PLAYING = '7a1c2b3a-0000-4000-8000-00000000ad42';
const NO_TEAM = '7a1c2b3a-0000-4000-8000-00000000ad43';
const emailOf = (id: string) => `${id}@example.test`;

describe('the invites the panel lists', () => {
  let db: Database;
  let rows: InviteRow[];
  let franchise: string;

  beforeAll(async () => {
    db = await openServerTestDatabase();
    await adminForTest(db, ADMIN);
    await db.update(users).set({ displayName: 'Coach Admin' }).where(eq(users.id, ADMIN));
    const [team] = await db.select().from(teams).limit(1);
    franchise = `${team!.city} ${team!.name}`;

    const career = await careerForTest(db, team!.id, PLAYING);
    const { gameId, otherGameId, laterGameId } = await teamGameForTest(db, {
      teamId: team!.id,
      career,
    });
    // The career team's game and another team's game of the same week end; the later one does not.
    await db
      .update(games)
      .set({ status: 'completed', updatedAt: '2026-10-20T20:00:00.000Z' })
      .where(inArray(games.id, [gameId, otherGameId]));
    expect(laterGameId).not.toBe(gameId);
    await db.execute(
      sql`update auth.users set last_sign_in_at = '2026-10-22T09:00:00Z' where id = ${PLAYING}`
    );
    await signUpForTest(db, NO_TEAM);

    await db.insert(gameInvites).values([
      { email: emailOf(PLAYING), invitedBy: ADMIN, createdAt: new Date('2026-10-24T09:00:00Z') },
      { email: emailOf(NO_TEAM), createdAt: new Date('2026-10-23T09:00:00Z') },
      {
        email: 'coach.gone@example.com',
        revokedAt: new Date(),
        createdAt: new Date('2026-10-22T09:00:00Z'),
      },
    ]);
    await db.insert(welcomeEmails).values([
      {
        inviteEmail: emailOf(PLAYING),
        status: 'bounced',
        createdAt: new Date('2026-10-24T09:00:01Z'),
      },
      {
        inviteEmail: emailOf(PLAYING),
        status: 'delivered',
        createdAt: new Date('2026-10-24T10:00:00Z'),
      },
    ]);
    rows = await listInvites(db);
  });

  it('shows who invited, the latest welcome email, the account, franchise, games and last access', () => {
    expect(rows[0]).toEqual({
      email: emailOf(PLAYING),
      invitedAt: '2026-10-24T09:00:00.000Z',
      invitedBy: 'Coach Admin',
      revokedAt: null,
      welcome: { status: 'delivered', sentAt: '2026-10-24T10:00:00.000Z', error: null },
      hasAccount: true,
      franchise,
      gamesPlayed: 1,
      lastGameAt: '2026-10-20T20:00:00.000Z',
      lastAccessAt: '2026-10-22T09:00:00.000Z',
    });
  });

  it('shows an invite from outside the panel with an account and no team, and a revoked one', () => {
    expect(rows.slice(1)).toEqual([
      expect.objectContaining({
        email: emailOf(NO_TEAM),
        invitedBy: null,
        welcome: null,
        hasAccount: true,
        franchise: null,
        gamesPlayed: 0,
        lastAccessAt: null,
      }),
      expect.objectContaining({
        email: 'coach.gone@example.com',
        revokedAt: expect.any(String),
        hasAccount: false,
      }),
    ]);
  });

  it('counts the totals over the invites that are not revoked', () => {
    expect(inviteTotals(rows, new Date('2026-10-24T12:00:00Z'))).toEqual({
      invited: 2,
      accounts: 2,
      played: 1,
      activeThisWeek: 1,
    });
    expect(inviteTotals(rows, new Date('2026-11-01T12:00:00Z')).activeThisWeek).toBe(0);
  });
});
