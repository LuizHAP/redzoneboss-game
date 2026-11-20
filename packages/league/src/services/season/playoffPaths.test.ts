import { games } from '@endzone/database/schema/games';
import { teamStats } from '@endzone/database/schema/seasons';
import { createTestDatabase, snapshotTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, isNotNull, lte } from 'drizzle-orm';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { advanceSeasonWeek } from './advanceSeasonWeek';
import { careerSeasonForTest, seasonRow } from '../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';
import { runOffseason } from '../offseason/runOffseason';
import { openWatchRound } from '../watchGame/openWatchRound';
import { revealRoundTo } from '../watchGame/revealRoundTo';

const LONG = 900_000;
const WILD_CARD = 18;
const SUPER_BOWL = 21;
const STEP = 15;

let snapshot: Blob;
let seasonId: string;
let careerId: string;
const TEAM = 'team-gb';

// One regular season ended, then copied for each path, so every path starts from the same rows.
beforeAll(async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const db = await createTestDatabase();
  const career = await careerSeasonForTest(db, TEAM);
  seasonId = career.seasonId;
  careerId = career.id;
  const regular = and(eq(games.seasonId, seasonId), lte(games.week, 16));
  await db.update(games).set({ status: 'completed', homeScore: 24, awayScore: 17 }).where(regular);
  // Ties are broken by a draw seeded from the career, so Green Bay loses every game to stay out.
  await db
    .update(games)
    .set({ homeScore: 0, awayScore: 30 })
    .where(and(regular, eq(games.homeTeamId, TEAM)));
  await db
    .update(games)
    .set({ homeScore: 30, awayScore: 0 })
    .where(and(regular, eq(games.awayTeamId, TEAM)));
  await advanceSeasonWeek(db, { seasonId, week: 17 });
  snapshot = await snapshotTestDatabase();
}, LONG);

async function roundByRound(db: Database): Promise<void> {
  for (let week = WILD_CARD; week <= SUPER_BOWL; week++) {
    await advanceSeasonWeek(db, { seasonId, week, weekPlayer: weekPlayerForTest(db) });
  }
}

// Every round watched on the round screen's clock; reopening a finished round moves the season on,
// as the round screen's "Watch the next round" does, until the Super Bowl ends it.
async function watchingEveryRound(db: Database): Promise<void> {
  const open = (week: number) =>
    openWatchRound(db, { seasonId, week, teamId: TEAM }, weekPlayerForTest(db));
  let opened = await open(WILD_CARD);
  while (opened.kind === 'round') {
    const { week } = opened.round;
    for (let clock = STEP; ; clock += STEP) {
      const { round } = await revealRoundTo(db, { seasonId, week }, clock);
      if (round.complete) break;
    }
    opened = await open(week);
  }
  expect(opened.kind).toBe('seasonComplete');
}

async function playoffsOf(db: Database) {
  const played = await db
    .select({
      round: games.playoffRound,
      home: games.homeTeamId,
      away: games.awayTeamId,
      homeScore: games.homeScore,
      awayScore: games.awayScore,
    })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), isNotNull(games.playoffRound)))
    .orderBy(asc(games.week), asc(games.homeTeamId));
  const finishes = await db
    .select({ team: teamStats.teamId, finish: teamStats.playoffFinish })
    .from(teamStats)
    .where(eq(teamStats.seasonId, seasonId))
    .orderBy(asc(teamStats.teamId));
  return { played, finishes, status: (await seasonRow(db, seasonId)).status };
}

async function nextSeasonOf(db: Database) {
  const next = await runOffseason(db, careerId, seasonId, { coachRenewals: 'automatic' });
  return db
    .select({ week: games.week, home: games.homeTeamId, away: games.awayTeamId })
    .from(games)
    .where(eq(games.seasonId, next.seasonId))
    .orderBy(asc(games.week), asc(games.homeTeamId));
}

describe('the same playoffs whichever way the player finishes them', () => {
  it(
    'leaves the same games, scores, finishes and champion, and the same next season',
    async () => {
      const first = await createTestDatabase({ from: snapshot });
      await roundByRound(first);
      const byRound = await playoffsOf(first);
      const nextByRound = await nextSeasonOf(first);

      const second = await createTestDatabase({ from: snapshot });
      await watchingEveryRound(second);
      const watched = await playoffsOf(second);
      const nextWatched = await nextSeasonOf(second);

      expect(byRound.status).toBe('completed');
      expect(byRound.played).toHaveLength(13);
      expect(byRound.finishes.filter((row) => row.finish === 'champion')).toHaveLength(1);
      expect(watched).toEqual(byRound);
      expect(nextWatched).toEqual(nextByRound);
    },
    LONG
  );
});
