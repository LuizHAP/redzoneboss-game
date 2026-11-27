import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import { drafts } from '@endzone/database/schema/drafts';
import { games } from '@endzone/database/schema/games';
import { players } from '@endzone/database/schema/players';
import { seasons } from '@endzone/database/schema/seasons';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, eq, inArray, or } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fastForwardWeek } from './fastForwardWeek';
import { readLeaguePlayers } from '../../../repositories/market/marketRows';
import { DrizzlePlayerRepository } from '../../../repositories/player/drizzlePlayerRepository';
import { accountForTest } from '../../../testing/accountForTest';
import { BackgroundGameSimulationFacade } from '../../backgroundGameSimulation/backgroundGameSimulationFacade';
import { PlayExecutionService } from '../../backgroundGameSimulation/playExecutionService';
import { startCareer } from '../../career/startCareer';
import type { ActiveCareer } from '../../career/types';
import { readyForWeekOne } from '../../draft/readyForWeekOne';
import { runOffseason } from '../../offseason/runOffseason';

const LONG = 180_000;
const TEAM = 'team-kc';

let db: Database;
let career: ActiveCareer;
let facade: BackgroundGameSimulationFacade;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  career = await startCareer(
    db,
    await accountForTest(db, '5c1a0000-0000-4000-8000-0000000000c2'),
    TEAM
  );
  facade = new BackgroundGameSimulationFacade(
    new PlayExecutionService(new DrizzlePlayerRepository(db)),
    db
  );
  await db.update(seasons).set({ status: 'completed' }).where(eq(seasons.id, career.seasonId));
});

async function startedByTheCoach(renewals: 'decided' | 'automatic') {
  return db.transaction((tx) =>
    runOffseason(tx, career.id, career.seasonId, { coachRenewals: renewals })
  );
}

async function letPlayersExpire(): Promise<void> {
  const leaving = await db
    .select({ id: careerPlayers.playerId })
    .from(careerPlayers)
    .innerJoin(players, eq(players.id, careerPlayers.playerId))
    .where(
      and(
        eq(careerPlayers.careerId, career.id),
        eq(careerPlayers.teamId, TEAM),
        inArray(players.position, ['K', 'WR', 'CB', 'DE'])
      )
    );
  await db
    .update(careerPlayers)
    .set({ contractYears: 1 })
    .where(
      and(
        eq(careerPlayers.careerId, career.id),
        inArray(
          careerPlayers.playerId,
          leaving.map((player) => player.id)
        )
      )
    );
}

describe('the fast forward after the coach started the next season', () => {
  it(
    'completes the draft the coach left open, then plays week 1',
    async () => {
      const next = await startedByTheCoach('automatic');

      const step = await fastForwardWeek(db, career.id, facade);

      expect(step.closed).toMatchObject({ kind: 'week', week: 1 });
      const [draft] = await db.select().from(drafts).where(eq(drafts.seasonId, next.seasonId));
      expect(draft?.status).toBe('complete');
      const active = (await readLeaguePlayers(db, career.id)).filter(
        (player) => player.status === 'active' && player.teamId !== TEAM
      );
      for (const teamId of new Set(active.map((player) => player.teamId))) {
        for (const position of ['K', 'P']) {
          expect(
            active.some((p) => p.teamId === teamId && p.position === position),
            `${teamId} has no active ${position}`
          ).toBe(true);
        }
      }
    },
    LONG
  );

  it(
    'refuses week 1 before its kickoff when the players who left took the roster under 46',
    async () => {
      await letPlayersExpire();
      const next = await startedByTheCoach('decided');

      const step = fastForwardWeek(db, career.id, facade);

      await expect(step).rejects.toMatchObject({ statusCode: 409 });
      await expect(step).rejects.toThrow(/not ready for week 1: it needs 46 active players/);
      const [own] = await db
        .select({ status: games.status })
        .from(games)
        .where(
          and(
            eq(games.seasonId, next.seasonId),
            eq(games.week, 1),
            or(eq(games.homeTeamId, TEAM), eq(games.awayTeamId, TEAM))
          )
        );
      expect(own?.status).toBe('scheduled');
    },
    LONG
  );

  it(
    'checks the roster only before week 1 closes',
    async () => {
      await letPlayersExpire();
      const next = await startedByTheCoach('decided');
      await fastForwardWeek(db, career.id, facade).catch(() => undefined);

      await db.update(seasons).set({ currentWeek: 2 }).where(eq(seasons.id, next.seasonId));

      await expect(readyForWeekOne(db, next.seasonId)).resolves.toBeUndefined();
    },
    LONG
  );
});
