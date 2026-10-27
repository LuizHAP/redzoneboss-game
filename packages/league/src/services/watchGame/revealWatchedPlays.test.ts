import { games, plays } from '@endzone/database/schema/games';
import { decidedPlays } from '@endzone/database/schema/liveGames';
import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import type { Database } from '@endzone/database/types';
import { and, asc, eq, lte } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { readWatchedGame } from './readWatchedGame';
import { revealRoundTo } from './revealRoundTo';
import { revealWatchedPlays } from './revealWatchedPlays';
import { careerSeasonForTest } from '../../testing/careerSeasonForTest';
import { weekPlayerForTest } from '../../testing/weekPlayerForTest';
import { advanceSeasonWeek } from '../season/advanceSeasonWeek';
import { decideRoundGames } from '../season/decideRoundGames/decideRoundGames';

const WILD_CARD = 18;

let db: Database;
let seasonId: string;
let gameId: string;
let otherId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  seasonId = (await careerSeasonForTest(db)).seasonId;
  await db
    .update(games)
    .set({ status: 'completed', homeScore: 24, awayScore: 17 })
    .where(and(eq(games.seasonId, seasonId), lte(games.week, 16)));
  await advanceSeasonWeek(db, { seasonId, week: 17 });
  await decideRoundGames(db, { seasonId, week: WILD_CARD }, weekPlayerForTest(db));
  const round = await db
    .select({ id: games.id })
    .from(games)
    .where(and(eq(games.seasonId, seasonId), eq(games.week, WILD_CARD)))
    .orderBy(asc(games.id));
  gameId = round[0]!.id;
  otherId = round[1]!.id;
});

const decidedOf = (id: string) =>
  db
    .select()
    .from(decidedPlays)
    .where(eq(decidedPlays.gameId, id))
    .orderBy(asc(decidedPlays.ordinal));
const copied = async (id: string) =>
  (await db.select({ id: plays.id }).from(plays).where(eq(plays.gameId, id))).length;

describe('watching one game of the round', () => {
  it('reveals its next snap, and the rest of the round to the same clock', async () => {
    await revealRoundTo(db, { seasonId, week: WILD_CARD }, 600);
    const opened = await readWatchedGame(db, gameId);

    const watched = await revealWatchedPlays(db, gameId, opened.nextSnap);

    expect(watched.kind).toBe('played');
    if (watched.kind !== 'played') return;
    expect(watched.play).not.toBeNull();
    expect(watched.nextSnap).toBeGreaterThan(opened.nextSnap);
    expect(await copied(gameId)).toBe(watched.nextSnap);
    const other = await decidedOf(otherId);
    const shownElsewhere = other.filter((row) => row.revealed);
    expect(shownElsewhere.length).toBeGreaterThan(0);
    expect(watched.week.find((line) => line.id === gameId)).toBeUndefined();
  }, 120_000);

  it('reveals nothing for a snap that is not the next one, and says which is', async () => {
    const opened = await readWatchedGame(db, gameId);
    await revealWatchedPlays(db, gameId, opened.nextSnap);
    const before = await copied(gameId);

    const stale = await revealWatchedPlays(db, gameId, opened.nextSnap);

    expect(stale).toMatchObject({ kind: 'stale' });
    expect(await copied(gameId)).toBe(before);
  }, 120_000);

  it('reveals the final with the decided score, and answers the finished game after it', async () => {
    const rows = await decidedOf(gameId);
    const final = rows.at(-1)!;
    await revealRoundTo(db, { seasonId, week: WILD_CARD }, final.elapsedStart);
    const opened = await readWatchedGame(db, gameId);

    const watched = await revealWatchedPlays(db, gameId, opened.nextSnap);

    expect(watched).toMatchObject({
      kind: 'played',
      endedNow: true,
      nextSnap: null,
      gameState: { isCompleted: true, homeScore: final.homeScore, awayScore: final.awayScore },
    });
    expect(await revealWatchedPlays(db, gameId, rows.length)).toMatchObject({
      kind: 'played',
      play: null,
      endedNow: false,
    });
  }, 120_000);

  it('opens a half-watched game on its plays so far', async () => {
    await revealRoundTo(db, { seasonId, week: WILD_CARD }, 1800);

    const opened = await readWatchedGame(db, gameId);

    expect(opened.plays.length).toBe(opened.nextSnap);
    expect(opened.plays.length).toBeGreaterThan(20);
    expect(opened.gameState.isCompleted).toBe(false);
  }, 120_000);
});
