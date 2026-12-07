import { games, playerStats, plays, players, seasons } from '@endzone/database/schema/schema';
import type { NewPlayerStats, Play } from '@endzone/database/schema/schema';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { oneGamePerWeek } from '@endzone/league/testing/weekGameTestHelpers';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import {
  isPassPlayType,
  isRunPlayType,
  updatePlayerStatsFromPlay,
  updateReceiverStatsFromPlay,
} from '../stats/statsCalculators';

const GAMES = 4;
const COUNTED = [
  'attempts',
  'completions',
  'passingYards',
  'carries',
  'rushingYards',
  'targets',
  'receptions',
  'receivingYards',
  'passingTouchdowns',
  'rushingTouchdowns',
  'receivingTouchdowns',
] as const;

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let seasonId: string;
let gamePlays: Play[];

beforeAll(async () => {
  db = await initTestDatabase();
  seasonId = (await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1))[0]!.id;
  const played = (await oneGamePerWeek(seasonId, GAMES)).map((game) => game.id);
  for (const gameId of played) await backgroundGameSimulation.finishLiveGame(gameId);
  // Finishing a game also reveals the week's other games, so the season holds all of their plays
  const rows = await db
    .select({ play: plays })
    .from(plays)
    .innerJoin(games, eq(games.id, plays.gameId))
    .where(eq(games.seasonId, seasonId));
  gamePlays = rows.map((row) => row.play).filter((play) => play.result !== 'penalty');
}, 240_000);

describe('the season stats after finished games', () => {
  it('name a player on every pass and run row', () => {
    const scrimmage = gamePlays.filter(
      (play) => isPassPlayType(play.playType) || isRunPlayType(play.playType)
    );
    expect(scrimmage.length).toBeGreaterThan(0);
    expect(scrimmage.filter((play) => play.playerId == null)).toEqual([]);
  });

  it('equal the sum of the plays that name each player', async () => {
    const expected = new Map<string, Omit<NewPlayerStats, 'seasonId'>>();
    for (const play of gamePlays) {
      if (play.playerId != null) updatePlayerStatsFromPlay(expected, play.playerId, play);
      if (isPassPlayType(play.playType) && play.secondaryPlayerId != null) {
        updateReceiverStatsFromPlay(expected, play.secondaryPlayerId, play);
      }
    }

    const stored = await db.select().from(playerStats).where(eq(playerStats.seasonId, seasonId));
    const byPlayer = new Map(stored.map((row) => [row.playerId, row]));
    expect(expected.size).toBeGreaterThan(0);
    for (const [playerId, stats] of expected) {
      const row = byPlayer.get(playerId);
      const pick = (source: Record<string, unknown> | undefined) =>
        Object.fromEntries(COUNTED.map((key) => [key, source?.[key] ?? 0]));
      expect({ playerId, ...pick(row) }).toEqual({ playerId, ...pick(stats) });
    }
  });

  it("give the team's highest-rated active quarterback every passing yard of each game", async () => {
    const roster = await db.select().from(players);
    const topRating = new Map<string, number>();
    const quarterbacks = roster.filter(
      (p) => p.position === 'QB' && p.status === 'active' && p.teamId != null
    );
    for (const qb of quarterbacks) {
      topRating.set(qb.teamId!, Math.max(topRating.get(qb.teamId!) ?? 0, qb.overallRating));
    }
    const bestQbs = (teamId: string) =>
      quarterbacks
        .filter((qb) => qb.teamId === teamId && qb.overallRating === topRating.get(teamId))
        .map((qb) => qb.id);

    const passers = new Map<string, Set<string | null>>();
    for (const play of gamePlays.filter((p) => isPassPlayType(p.playType))) {
      const key = `${play.gameId}:${play.teamId}`;
      passers.set(key, (passers.get(key) ?? new Set()).add(play.playerId));
    }
    expect(passers.size).toBeGreaterThan(0);
    for (const [key, ids] of passers) {
      const teamId = key.split(':')[1]!;
      expect(ids.size).toBe(1);
      expect(bestQbs(teamId)).toContain([...ids][0]);
    }
  });
});
