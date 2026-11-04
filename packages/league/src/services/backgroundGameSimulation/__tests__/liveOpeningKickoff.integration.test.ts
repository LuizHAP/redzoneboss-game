import { games, plays, seasons } from '@endzone/database/schema/schema';
import { RandomGenerator } from '@endzone/engine/randomGenerator';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { RETURN_TOUCHDOWN } from '@endzone/shared/constants/nfl.constants';
import { and, count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

let db: Awaited<ReturnType<typeof initTestDatabase>>;
let gameId: string;

beforeAll(async () => {
  db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  gameId = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
  )[0]!.id;
  const rollSuccess = RandomGenerator.prototype.rollSuccess;
  vi.spyOn(RandomGenerator.prototype, 'rollSuccess').mockImplementation(function (
    this: RandomGenerator,
    probability: number
  ) {
    return probability === RETURN_TOUCHDOWN.KICKOFF ? false : rollSuccess.call(this, probability);
  });
});

afterAll(async () => {
  vi.restoreAllMocks();
});

describe('the opening kickoff of a live game', () => {
  // The live game always kicked off to the home team, whoever won the coin toss, and the
  // kickoff the player saw was drawn in the browser, not the one the game went on from.
  it('goes to the team the coin toss gave the ball, and the first snap starts where it ends', async () => {
    const { kickoff, gameState } = await backgroundGameSimulation.executeLiveOpeningKickoff(
      gameId,
      'away'
    );

    expect(kickoff.receivingTeam).toBe('away');
    expect(gameState.possession).toBe('away');
    expect(gameState.yardLine).toBe(kickoff.startingYardLine);

    const { play } = await backgroundGameSimulation.executeLivePlay(gameId, 'auto');
    const [kickoffs] = await db
      .select({ n: count() })
      .from(plays)
      .where(and(eq(plays.gameId, gameId), eq(plays.playType, 'kickoff')));

    expect(play.yardLine).toBe(kickoff.startingYardLine);
    expect(kickoffs!.n).toBe(1);
  });

  it('cannot kick off a game twice', async () => {
    await expect(
      backgroundGameSimulation.executeLiveOpeningKickoff(gameId, 'home')
    ).rejects.toThrow('Game has already kicked off');
  });
});
