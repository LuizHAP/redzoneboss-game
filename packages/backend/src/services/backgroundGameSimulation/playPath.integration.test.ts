import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { backgroundGameSimulation } from './backgroundGameSimulation';
import type { FollowUpPlayView, LivePlayView } from './types';

import { games, seasons } from '@/db/schema/schema';
import { initTestDatabase } from '@/tests/testDatabase';

const GAMES = 6;
const onField = (yardLine: number) => Math.min(110, Math.max(-10, yardLine));

const snaps: { play: LivePlayView; followUps: FollowUpPlayView[]; quarterAfter: number }[] = [];

beforeAll(async () => {
  const db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  const weekOne = (
    await db
      .select()
      .from(games)
      .where(and(eq(games.seasonId, seasonId), eq(games.week, 1)))
      .limit(GAMES)
  ).map((game) => game.id);

  for (const gameId of weekOne) {
    for (let i = 0; i < 400; i++) {
      const response = await backgroundGameSimulation.executeLivePlay(gameId, 'auto');
      snaps.push({
        play: response.play,
        followUps: response.followUps,
        quarterAfter: response.gameState.quarter,
      });
      if (response.gameState.isCompleted) break;
    }
  }
}, 180_000);

afterAll(async () => {
  await backgroundGameSimulation.stopAll();
});

const lastTo = (play: LivePlayView) => play.path!.segments.at(-1)!.to;

// Over whole games, each snap's path must end where the ball did, so the replay never draws a play
// the game didn't run.
describe('the path of every snap of whole games', () => {
  it('ends a completed pass or a run where the ball was downed', () => {
    const carried = snaps
      .map(({ play }) => play)
      .filter(
        (play) =>
          play.path !== null &&
          (['complete', 'rush', 'touchdown'].includes(play.result) || play.result === 'sack')
      );

    expect(carried.length).toBeGreaterThan(100);
    for (const play of carried) {
      expect(lastTo(play)).toBe(onField(play.yardLine + play.yardsGained));
      expect(play.path!.segments[0]!.from).toBe(play.yardLine);
    }
  });

  it('flies every pass thrown, caught or not, from the line of scrimmage', () => {
    const thrown = snaps
      .map(({ play }) => play)
      .filter((play) => ['incomplete', 'interception'].includes(play.result));

    expect(thrown.length).toBeGreaterThan(10);
    for (const play of thrown) {
      expect(play.path!.segments[0]).toMatchObject({ kind: 'air', from: play.yardLine });
    }
  });

  it("nets a punt's kick and return to the yards it gave up", () => {
    const punts = snaps.map(({ play }) => play).filter((play) => play.playType === 'punt');

    expect(punts.length).toBeGreaterThan(5);
    for (const punt of punts) {
      expect(punt.path!.segments[0]!.kind).toBe('kick');
      if (lastTo(punt) < 100) expect(lastTo(punt)).toBe(punt.yardLine - punt.yardsGained);
    }
  });

  it('kicks every kickoff from the 35, in the quarter it happens in', () => {
    const kickoffs = snaps.flatMap(({ play, followUps, quarterAfter }) =>
      followUps
        .filter((followUp) => followUp.playType === 'kickoff')
        .map((kickoff) => ({ kickoff, snapQuarter: play.quarter, quarterAfter }))
    );

    expect(kickoffs.length).toBeGreaterThan(10);
    for (const { kickoff, quarterAfter } of kickoffs) {
      expect(kickoff.path!.segments[0]).toMatchObject({ kind: 'kick', from: 35 });
      expect(kickoff.quarter).toBeLessThanOrEqual(quarterAfter);
    }
  });

  it('sends every missed field goal to one side of the posts', () => {
    const kicks = snaps.map(({ play }) => play).filter((play) => play.playType === 'field_goal');

    expect(kicks.length).toBeGreaterThan(3);
    for (const kick of kicks.filter((play) => play.result === 'missed')) {
      expect(['left', 'right']).toContain(kick.path!.segments[0]!.side);
    }
  });

  it('keeps every path on the field', () => {
    for (const { play, followUps } of snaps) {
      for (const path of [play.path, ...followUps.map((followUp) => followUp.path)]) {
        for (const segment of path?.segments ?? []) {
          expect(segment.from).toBeGreaterThanOrEqual(-10);
          expect(segment.to).toBeLessThanOrEqual(110);
        }
      }
    }
  });
});
