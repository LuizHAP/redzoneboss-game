import { decidedPlays, games, injuries, liveGames, plays } from '@endzone/database/schema/schema';
import { DrizzlePlayerRepository } from '@endzone/league/repositories/player/drizzlePlayerRepository';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { careerSeasonForTest } from '@endzone/league/testing/careerSeasonForTest';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import type { GameInjury } from '@endzone/shared/types/injury';
import { and, asc, eq, ne, or, sql } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';

import { BackgroundGameSimulationFacade } from '../backgroundGameSimulationFacade';
import { PlayExecutionService } from '../playExecutionService';
import type { LiveInjuryView } from '../types';

// A rate high enough that every game is hurt in, so the tests do not depend on a lucky draw
vi.mock('@endzone/engine/injuries/injuryConstants', async (original) => ({
  ...(await original<typeof import('@endzone/engine/injuries/injuryConstants')>()),
  INJURY_RATE_PER_WEIGHT: 0.004,
}));

const GAME = 'injury-live-game';

async function careerGame() {
  const db = await initTestDatabase();
  const career = await careerSeasonForTest(db);
  const [game] = await db
    .select()
    .from(games)
    .where(
      and(
        eq(games.seasonId, career.seasonId),
        eq(games.week, 1),
        or(eq(games.homeTeamId, career.teamId), eq(games.awayTeamId, career.teamId))
      )
    );
  await db.update(games).set({ id: GAME }).where(eq(games.id, game!.id));
  return { db, career, game: { ...game!, id: GAME } };
}

async function playSnapBySnap(first = true) {
  const seen: LiveInjuryView[] = [];
  let state = await backgroundGameSimulation.executeLivePlay(GAME, 'auto');
  seen.push(...state.play.injuries);
  for (let play = 0; play < 600 && !state.gameState.isCompleted; play++) {
    state = await backgroundGameSimulation.executeLivePlay(GAME, 'auto');
    seen.push(...state.play.injuries);
    if (!first) break;
  }
  return seen;
}

const summary = (rows: Array<(typeof injuries)['$inferSelect']>) =>
  rows
    .map((row) => `${row.playerId}:${row.name}:${row.seasonEnding ? 'season' : row.weeksOut}`)
    .sort();

describe('injuries in a career live game', () => {
  it('keeps a hurt player out of every later play, through a restart, and saves the new starters', async () => {
    const { db } = await careerGame();

    let hurt: LiveInjuryView | undefined;
    let state = await backgroundGameSimulation.executeLivePlay(GAME, 'auto');
    for (let play = 0; play < 600 && hurt === undefined; play++) {
      hurt = state.play.injuries[0];
      if (hurt === undefined) state = await backgroundGameSimulation.executeLivePlay(GAME, 'auto');
    }
    expect(hurt).toBeDefined();
    expect(hurt).toMatchObject({ playerId: expect.any(String), playerName: expect.any(String) });
    expect(['home', 'away']).toContain(hurt!.side);

    const [saved] = await db.select().from(liveGames).where(eq(liveGames.gameId, GAME));
    const rosters = saved!.rosters as {
      sharedHomeRoster: { players: Array<{ id: string; injury?: unknown }>; starters: unknown };
      sharedAwayRoster: { players: Array<{ id: string; injury?: unknown }>; starters: unknown };
    };
    const roster = hurt!.side === 'home' ? rosters.sharedHomeRoster : rosters.sharedAwayRoster;
    expect(roster.players.find((player) => player.id === hurt!.playerId)?.injury).toBeDefined();
    expect(JSON.stringify(roster.starters)).not.toContain(hurt!.playerId);

    const restarted = new BackgroundGameSimulationFacade(
      new PlayExecutionService(new DrizzlePlayerRepository(db)),
      db
    );
    const before = (await db.select().from(plays).where(eq(plays.gameId, GAME))).length;
    for (let play = 0; play < 40; play++) {
      const next = await restarted.executeLivePlay(GAME, 'auto');
      if (next.gameState.isCompleted) break;
    }
    const later = (
      await db.select().from(plays).where(eq(plays.gameId, GAME)).orderBy(asc(plays.sequence))
    ).slice(before);
    expect(later.length).toBeGreaterThan(10);
    for (const play of later) {
      expect([play.playerId, play.secondaryPlayerId, play.defensivePlayerId]).not.toContain(
        hurt!.playerId
      );
    }
  });

  it('draws the same injuries snap by snap and in one finish, and saves them with the right team, week and starter', async () => {
    const first = await careerGame();
    const snapBySnap = await playSnapBySnap();
    const rows = await first.db.select().from(injuries).where(eq(injuries.gameId, GAME));

    const second = await careerGame();
    await backgroundGameSimulation.executeLivePlay(GAME, 'auto');
    const finished = await backgroundGameSimulation.finishLiveGame(GAME);
    const finishedRows = await second.db.select().from(injuries).where(eq(injuries.gameId, GAME));

    expect(snapBySnap.length).toBeGreaterThan(3);
    expect(summary(finishedRows)).toEqual(summary(rows));
    expect(rows).toHaveLength(snapBySnap.length);
    for (const row of rows) {
      expect(row).toMatchObject({ week: 1, careerId: first.career.id, status: 'open' });
      expect([first.game.homeTeamId, first.game.awayTeamId]).toContain(row.teamId);
      expect(typeof row.starter).toBe('boolean');
    }
    expect(finished.injuries.length).toBeGreaterThan(0);
  });

  it('writes the other games injuries when they are revealed to their end, and once', async () => {
    const { db, game } = await careerGame();
    await backgroundGameSimulation.executeLivePlay(GAME, 'auto');

    const others = await db
      .select({ id: games.id })
      .from(games)
      .where(and(eq(games.seasonId, game.seasonId), eq(games.week, 1), ne(games.id, GAME)));
    const otherIds = others.map((other) => other.id);
    const decided = await db.select().from(decidedPlays).where(eq(decidedPlays.isFinal, true));
    const carried = decided.reduce(
      (sum, row) => sum + ((row.injuries as GameInjury[] | null)?.length ?? 0),
      0
    );
    const early = await db.select().from(injuries);
    const earlyOther = early.filter((row) => otherIds.includes(row.gameId));

    await backgroundGameSimulation.finishLiveGame(GAME);
    const written = (await db.select().from(injuries)).filter((row) =>
      otherIds.includes(row.gameId)
    );

    expect(carried).toBeGreaterThan(5);
    expect(earlyOther.length).toBeLessThan(carried);
    expect(written).toHaveLength(carried);
  });

  it('returns the injuries of the whole play list when the game is reopened', async () => {
    await careerGame();
    const seen = await playSnapBySnap();

    const read = await backgroundGameSimulation.readLiveGame(GAME);

    expect(read.injuries.map((injury) => injury.playerId).sort()).toEqual(
      seen.map((injury) => injury.playerId).sort()
    );
    for (const injury of read.injuries) {
      expect(injury.afterPlay).toBeGreaterThanOrEqual(0);
      expect(injury.afterPlay).toBeLessThan(read.plays.length);
    }
  });

  it('places each injury exactly after the play, or the kickoff, that drew it', async () => {
    const { db } = await careerGame();
    const followUps = new Set(['kickoff', 'extra_point', 'two_point_conversion']);
    const requests: Array<{ before: number; after: number }> = [];
    const drawn: Array<{ request: number; playerId: string }> = [];
    let state = { gameState: { isCompleted: false } };
    for (let n = 0; n < 600 && !state.gameState.isCompleted; n++) {
      const before = (await db.select().from(plays).where(eq(plays.gameId, GAME))).length;
      const response = await backgroundGameSimulation.executeLivePlay(GAME, 'auto');
      const after = (await db.select().from(plays).where(eq(plays.gameId, GAME))).length;
      requests.push({ before, after });
      for (const injury of response.play.injuries) {
        drawn.push({ request: requests.length - 1, playerId: injury.playerId });
      }
      state = response;
    }
    const rows = await db
      .select()
      .from(plays)
      .where(eq(plays.gameId, GAME))
      .orderBy(asc(plays.sequence));
    const [live] = await db.select().from(liveGames).where(eq(liveGames.gameId, GAME));
    const saved = (
      live!.situation as { injuries: Array<{ playerId: string; afterKickoff?: boolean }> }
    ).injuries;
    const read = await backgroundGameSimulation.readLiveGame(GAME);

    expect(read.injuries.length).toBeGreaterThan(5);
    expect(saved.some((injury) => injury.afterKickoff === true)).toBe(true);
    expect(saved.some((injury) => injury.afterKickoff !== true)).toBe(true);
    for (const injury of read.injuries) {
      const request = requests[drawn.find((entry) => entry.playerId === injury.playerId)!.request]!;
      const block = rows.slice(request.before, request.after);
      const snap = request.before + block.findIndex((play) => !followUps.has(play.playType));
      const kickoff =
        saved.find((entry) => entry.playerId === injury.playerId)!.afterKickoff === true;
      expect(injury.afterPlay).toBe(kickoff ? request.after - 1 : snap);
    }
  });

  it('draws nothing in a base-season game', async () => {
    const db = await initTestDatabase();
    const [game] = await db
      .select()
      .from(games)
      .where(
        and(
          sql`${games.seasonId} = (select id from seasons where career_id is null limit 1)`,
          eq(games.week, 1)
        )
      )
      .limit(1);

    await backgroundGameSimulation.executeLivePlay(game!.id, 'auto');
    const finished = await backgroundGameSimulation.finishLiveGame(game!.id);

    expect(finished.injuries).toEqual([]);
    expect(await db.select().from(injuries)).toEqual([]);
    const [saved] = await db.select().from(liveGames).where(eq(liveGames.gameId, game!.id));
    expect(saved!.situation).not.toHaveProperty('injuries');
  });
});
