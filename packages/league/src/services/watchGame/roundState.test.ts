import { games } from '@endzone/database/schema/games';
import { decidedPlays } from '@endzone/database/schema/liveGames';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { roundState } from './roundState';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';
import { revealWeekGames } from '../backgroundGameSimulation/revealWeekGames/revealWeekGames';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';
import { decideRoundGames } from '../season/decideRoundGames/decideRoundGames';

const WILD_CARD = 18;

let db: Database;
let seasonId: string;
const week = () => ({ seasonId, week: WILD_CARD });

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
  await advanceSeasonWeek(db, { seasonId, week: 17 });
});

describe("a playoff round's state", () => {
  it('lists every game at kickoff before anything is decided', async () => {
    const round = await roundState(db, week(), 0);

    expect(round).toMatchObject({
      week: WILD_CARD,
      playoffRound: 'wild_card',
      revealedUntil: 0,
      endsAt: 0,
      scoring: [],
      complete: false,
    });
    expect(round.games).toHaveLength(6);
    expect(round.games[0]).toMatchObject({
      homeScore: 0,
      awayScore: 0,
      possession: null,
      status: 'scheduled',
      home: { abbreviation: expect.stringMatching(/^[A-Z]{2,3}$/) },
    });
  });

  it('follows each game to its last revealed play, the scores in clock order', async () => {
    await decideRoundGames(db, week(), weekPlayerForTest(db));
    await db.transaction((tx) => revealWeekGames(tx, week(), 1800));

    const round = await roundState(db, week(), 0);

    expect(round.revealedUntil).toBeGreaterThan(1700);
    expect(round.revealedUntil).toBeLessThanOrEqual(1800);
    expect(round.endsAt).toBeGreaterThan(3500);
    for (const line of round.games) {
      expect(line.status).toBe('in_progress');
      // The half's last play can leave the game at the 3rd quarter's 15:00.
      expect([2, 3]).toContain(line.quarter);
      expect(line.possession).not.toBeNull();
    }
    const points = round.games.reduce((sum, line) => sum + line.homeScore + line.awayScore, 0);
    expect(round.scoring.length).toBeGreaterThan(0);
    expect(points).toBeGreaterThan(0);
    const clock = round.scoring.map((score) => `${score.quarter}`);
    expect([...clock].sort()).toEqual(clock);
    expect(round.scoring.every((score) => score.description.length > 0)).toBe(true);
  }, 120_000);

  // After a punt the last play shown is the kicking team's, but the other team has the ball.
  it('gives the ball to the team that runs the next play, as the single game shows it', async () => {
    await decideRoundGames(db, week(), weekPlayerForTest(db));
    const rows = await db
      .select()
      .from(decidedPlays)
      .orderBy(asc(decidedPlays.gameId), asc(decidedPlays.ordinal));
    const teamOf = (row: (typeof rows)[number]) => row.row as { teamId: string; playType: string };
    const punt = rows.findIndex(
      (row, index) =>
        teamOf(row).playType === 'punt' &&
        rows[index + 1]?.gameId === row.gameId &&
        rows[index + 1]!.elapsedStart !== row.elapsedStart &&
        teamOf(rows[index + 1]!).teamId !== teamOf(row).teamId
    );
    expect(punt).toBeGreaterThanOrEqual(0);
    const kicked = rows[punt]!;
    await db.transaction((tx) => revealWeekGames(tx, week(), kicked.elapsedStart + 1));

    const line = (await roundState(db, week(), 0)).games.find((game) => game.id === kicked.gameId)!;

    const receiving = teamOf(rows[punt + 1]!).teamId;
    expect(line.possession).toBe(receiving === line.home.id ? 'home' : 'away');
  }, 120_000);

  it('answers only the scores revealed since the clock it is given', async () => {
    await decideRoundGames(db, week(), weekPlayerForTest(db));
    await db.transaction((tx) => revealWeekGames(tx, week(), 1800));
    const half = await roundState(db, week(), 0);
    await db.transaction((tx) => revealWeekGames(tx, week(), Infinity));

    const rest = await roundState(db, week(), half.revealedUntil);

    const all = await roundState(db, week(), 0);
    expect(rest.complete).toBe(true);
    expect(rest.games.every((line) => line.status === 'completed')).toBe(true);
    expect(half.scoring.length + rest.scoring.length).toBe(all.scoring.length);
  }, 120_000);
});
