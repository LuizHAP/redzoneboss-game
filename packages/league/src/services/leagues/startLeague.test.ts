import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { careers } from '@endzone/database/schema/careers';
import { games } from '@endzone/database/schema/games';
import { leagues } from '@endzone/database/schema/leagues';
import { players } from '@endzone/database/schema/players';
import { seasons, teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { eq, isNull } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { startLeague } from './startLeague';
import { nextDeadline } from '../../domains/leagues/weekDeadline/weekDeadline';
import { readHumanTeams } from '../../repositories/leagues/readHumanTeams';
import { accountForTest } from '../../testing/accountForTest';
import { leagueForTest } from '../../testing/leagueForTest';

const OWNER = '5c1a0000-0000-4000-8000-000000000ca1';
const ANN = '5c1a0000-0000-4000-8000-000000000ca2';
const BOB = '5c1a0000-0000-4000-8000-000000000ca3';
const NOW = new Date('2026-12-01T12:00:00Z');

let db: Database;
let groupId: string;
let leagueId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  for (const id of [OWNER, ANN, BOB]) await accountForTest(db, id);
  ({ groupId, leagueId } = await leagueForTest(db, {
    ownerId: OWNER,
    memberIds: [BOB],
    seats: [
      { userId: OWNER, teamId: 'team-gb' },
      { userId: ANN, teamId: 'team-kc' },
    ],
    timeZone: 'America/Sao_Paulo',
  }));
});

describe('startLeague', () => {
  it('builds one world with no user, one season at week 1 and one roster copy', async () => {
    const result = await startLeague(db, { ownerId: OWNER, groupId }, NOW);

    const deadline = nextDeadline({
      openedAt: NOW,
      minutesOfDay: 1260,
      timeZone: 'America/Sao_Paulo',
    }).toISOString();
    expect(result).toEqual({ status: 'started', humans: 2, deadlineAt: deadline, groupId });
    const world = await db.select().from(careers).where(eq(careers.leagueId, leagueId));
    expect(world).toHaveLength(1);
    expect(world[0]).toMatchObject({ userId: null, teamId: 'team-gb' });
    const [season] = await db.select().from(seasons).where(eq(seasons.careerId, world[0]!.id));
    expect(season).toMatchObject({ status: 'regular', currentWeek: 1 });
    const base = await db.select().from(games).where(eq(games.seasonId, 'season-2026'));
    expect(await db.select().from(games).where(eq(games.seasonId, season!.id))).toHaveLength(
      base.length
    );
    expect(
      await db.select().from(teamStats).where(eq(teamStats.seasonId, season!.id))
    ).toHaveLength(32);
    const leaguePlayers = await db.select().from(players).where(isNull(players.careerId));
    expect(
      await db.select().from(careerPlayers).where(eq(careerPlayers.careerId, world[0]!.id))
    ).toHaveLength(leaguePlayers.length);
    const [league] = await db.select().from(leagues).where(eq(leagues.id, leagueId));
    expect(league?.status).toBe('running');
    expect(new Date(league!.weekOpenedAt!).toISOString()).toBe(NOW.toISOString());
    expect(new Date(league!.deadlineAt!).toISOString()).toBe(deadline);
  });

  it("never reads the world's own club as a human's club", async () => {
    await startLeague(db, { ownerId: OWNER, groupId }, NOW);
    const [season] = await db
      .select()
      .from(seasons)
      .where(
        eq(
          seasons.careerId,
          (await db.select().from(careers).where(eq(careers.leagueId, leagueId)))[0]!.id
        )
      );

    expect(await readHumanTeams(db, season!.id)).toEqual(['team-gb', 'team-kc']);
  });

  it('refuses fewer than 2 humans with a club', async () => {
    await db.execute(
      (await import('drizzle-orm')).sql`delete from league_seats where user_id = ${ANN}`
    );

    expect(await startLeague(db, { ownerId: OWNER, groupId }, NOW)).toEqual({
      status: 'refused',
      reason: 'not_enough_humans',
    });
    expect(await db.select().from(careers).where(eq(careers.leagueId, leagueId))).toEqual([]);
  });

  it('refuses a non-owner and a non-member', async () => {
    expect(await startLeague(db, { ownerId: BOB, groupId }, NOW)).toEqual({
      status: 'refused',
      reason: 'not_owner',
    });
    expect(
      await startLeague(db, { ownerId: '5c1a0000-0000-4000-8000-000000000cff', groupId }, NOW)
    ).toEqual({
      status: 'refused',
      reason: 'not_found',
    });
  });

  it('refuses starting twice', async () => {
    await startLeague(db, { ownerId: OWNER, groupId }, NOW);

    expect(await startLeague(db, { ownerId: OWNER, groupId }, NOW)).toEqual({
      status: 'refused',
      reason: 'already_started',
    });
    expect(await db.select().from(careers).where(eq(careers.leagueId, leagueId))).toHaveLength(1);
  });
});
