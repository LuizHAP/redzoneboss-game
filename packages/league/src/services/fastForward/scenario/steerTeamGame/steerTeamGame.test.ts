import { games, plays } from '@endzone/database/schema/games';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { count, eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { steerTeamGame } from './steerTeamGame';
import { DrizzlePlayerRepository } from '../../../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../../../testing/accountForTest';
import { BackgroundGameSimulationFacade } from '../../../backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../../../backgroundGameSimulation/playExecutionService';
import { startCareer } from '../../../career/startCareer';
import { autoCompleteDraft } from '../../../draft/autoCompleteDraft';
import { readyForWeekOne } from '../../../draft/readyForWeekOne';
import { teamGameOfWeek } from '../../fastForwardWeek/careerPosition';

const LONG = 120_000;
const LIMITS = { perCall: 2, perGame: 3, budgetMs: 60_000 };

let db: Database;
let facade: BackgroundGameSimulationFacade;
let gameId: string;
let kickoffPlays: number;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  const career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000116b1'),
    'team-kc'
  );
  facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  await db.transaction((tx) => autoCompleteDraft(tx, career.id, career.seasonId));
  await readyForWeekOne(db, career.seasonId);
  gameId = (await teamGameOfWeek(db, career.seasonId, 'team-kc', 1))!.id;
  await facade.executeLiveOpeningKickoff(gameId, 'away');
  kickoffPlays = await playsOf();
});

async function playsOf(): Promise<number> {
  const [row] = await db.select({ n: count() }).from(plays).where(eq(plays.gameId, gameId));
  return row!.n;
}

async function statusOf(): Promise<string> {
  const [row] = await db.select({ status: games.status }).from(games).where(eq(games.id, gameId));
  return row!.status;
}

// Answers each attempt in turn; true keeps it.
function answers(...kept: boolean[]) {
  return () => Promise.resolve(kept.shift() ?? false);
}

describe("the attempts of one call on the team's game", () => {
  it(
    'stops at the call limit, goes on from there, and fails at the game limit',
    async () => {
      const never = () => Promise.resolve(false);

      const first = await steerTeamGame(facade, gameId, never, 0, LIMITS);
      expect(first).toEqual({ kind: 'pending', tried: 2, attempts: 2 });
      expect(await statusOf()).toBe('in_progress');

      const tried = first.kind === 'pending' ? first.tried : 0;
      const second = await steerTeamGame(facade, gameId, never, tried, LIMITS);
      expect(second).toEqual({ kind: 'exhausted', tried: 3, attempts: 1 });
      expect(await playsOf()).toBe(kickoffPlays);
      expect(await statusOf()).toBe('in_progress');
    },
    LONG
  );

  it(
    'keeps the first variation that meets the need, steered when it is not the first one',
    async () => {
      const kept = await steerTeamGame(facade, gameId, answers(false, true), 0, LIMITS);

      expect(kept).toEqual({ kind: 'kept', variation: 1, steered: true, attempts: 2 });
      expect(await statusOf()).toBe('completed');
    },
    LONG
  );

  it(
    "is not steered when the game's own seed already meets the need",
    async () => {
      const kept = await steerTeamGame(facade, gameId, answers(true), 0, LIMITS);

      expect(kept).toEqual({ kind: 'kept', variation: 0, steered: false, attempts: 1 });
    },
    LONG
  );
});
