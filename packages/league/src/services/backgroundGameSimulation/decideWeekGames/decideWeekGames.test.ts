import { games } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { decideWeekGames } from './decideWeekGames';
import { DrizzlePlayerRepository } from '../../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../../testing/accountForTest';
import { startedLeagueForTest } from '../../../testing/leagueForTest';
import { weekPlayerForTest } from '../../../testing/weekPlayerForTest';
import { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import { PlayExecutionService } from '../playExecutionService';

const A = '5c1a0000-0000-4000-8000-000000000bc1';
const B = '5c1a0000-0000-4000-8000-000000000bc2';

let db: Database;
let world: Awaited<ReturnType<typeof startedLeagueForTest>>;

beforeEach(async () => {
  db = await createTestDatabase();
  await accountForTest(db, A);
  await accountForTest(db, B);
  world = await startedLeagueForTest(db, {
    ownerId: A,
    seats: [
      { userId: A, teamId: 'team-gb' },
      { userId: B, teamId: 'team-kc' },
    ],
  });
});

const weekOne = () =>
  db
    .select()
    .from(games)
    .where(and(eq(games.seasonId, world.seasonId), eq(games.week, 1)));
const involves = (game: { homeTeamId: string; awayTeamId: string }, teams: string[]) =>
  teams.includes(game.homeTeamId) || teams.includes(game.awayTeamId);
const week = () => ({ seasonId: world.seasonId, week: 1 });

describe('decideWeekGames with skipped clubs', () => {
  it('leaves the games of the skipped clubs scheduled and decides the others', async () => {
    const humans = ['team-gb', 'team-kc'];
    const expected = (await weekOne()).filter((game) => !involves(game, humans));

    const decided = await decideWeekGames(db, week(), weekPlayerForTest(db), humans);

    expect(new Set(decided.map((play) => play.gameId))).toEqual(
      new Set(expected.map((game) => game.id))
    );
  });

  it('is identical to today with no skipped club', async () => {
    const player = weekPlayerForTest(db);

    const plain = await decideWeekGames(db, week(), player);
    const empty = await decideWeekGames(db, week(), player, []);

    const outline = (rows: typeof plain) =>
      rows.map(({ gameId, ordinal, homeScore, awayScore }) => [
        gameId,
        ordinal,
        homeScore,
        awayScore,
      ]);
    expect(outline(empty)).toEqual(outline(plain));
    expect(new Set(plain.map((play) => play.gameId)).size).toBe((await weekOne()).length);
  });

  it("does not decide another human's game at one human's opening kickoff", async () => {
    const facade = new BackgroundGameSimulationFacade(
      new PlayExecutionService(new DrizzlePlayerRepository(db)),
      db
    );
    const all = await weekOne();
    const mine = all.find((game) => involves(game, ['team-gb']))!;
    const theirs = all.find((game) => involves(game, ['team-kc']) && game.id !== mine.id);

    await facade.executeLiveOpeningKickoff(mine.id, 'home', 0);

    const after = await weekOne();
    expect(theirs).toBeDefined();
    expect(after.find((game) => game.id === theirs!.id)?.status).toBe('scheduled');
    const decidedOthers = after.filter(
      (game) => game.id !== mine.id && !involves(game, ['team-gb', 'team-kc'])
    );
    expect(decidedOthers.every((game) => game.status === 'in_progress')).toBe(true);
  });
});
