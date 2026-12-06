import { games, injuries, plays } from '@endzone/database/schema/schema';
import { and, asc, eq, or } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { BackgroundGameSimulationFacade } from './backgroundGameSimulationFacade';
import { PlayExecutionService } from './playExecutionService';
import { DrizzlePlayerRepository } from '../../repositories/player/drizzlePlayerRepository';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { initTestDatabase } from '../../testing/testDatabase';

vi.mock('@endzone/engine/injuries/injuryConstants', async (original) => ({
  ...(await original<typeof import('@endzone/engine/injuries/injuryConstants')>()),
  INJURY_RATE_PER_WEIGHT: 0.001,
}));

const PLAYED = './__snapshots__/seededCareerInjuries.week.json';
const GAME = 'seeded-career-injury-game';

describe('a seeded career game with injuries', () => {
  it('hurts the same players on every run, and none of them plays after', async () => {
    const db = await initTestDatabase();
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const career = await careerSeasonForTest(db, 'team-gb');
    const [game] = await db
      .select()
      .from(games)
      .where(
        and(
          eq(games.seasonId, career.seasonId),
          eq(games.week, 1),
          or(eq(games.homeTeamId, 'team-gb'), eq(games.awayTeamId, 'team-gb'))
        )
      );
    await db.update(games).set({ id: GAME }).where(eq(games.id, game!.id));

    const facade = new BackgroundGameSimulationFacade(
      new PlayExecutionService(new DrizzlePlayerRepository(db)),
      db,
      { aggressiveness: 'off' }
    );
    await facade.executeLivePlay(GAME, 'auto');
    await facade.finishLiveGame(GAME);

    const hurt = await db.select().from(injuries).where(eq(injuries.gameId, GAME));
    const played = await db
      .select()
      .from(plays)
      .where(eq(plays.gameId, GAME))
      .orderBy(asc(plays.sequence));
    const read = await facade.readLiveGame(GAME);
    const summary = read.injuries.map((injury) => {
      const after = played
        .slice(injury.afterPlay + 1)
        .filter((play) =>
          [play.playerId, play.secondaryPlayerId, play.defensivePlayerId].includes(injury.playerId)
        ).length;
      const row = hurt.find((candidate) => candidate.playerId === injury.playerId)!;
      return `${injury.playerId} ${injury.position} ${injury.injury} ${injury.weeks ?? 'season'} starter=${injury.starter} after=${injury.afterPlay} playsAfter=${after} saved=${row.weeksOut}`;
    });

    expect(summary.length).toBeGreaterThan(0);
    expect(summary.every((line) => line.includes('playsAfter=0'))).toBe(true);
    await expect(JSON.stringify(summary, null, 2)).toMatchFileSnapshot(PLAYED);
  }, 240_000);
});
