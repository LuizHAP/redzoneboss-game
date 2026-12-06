import { seasons } from '@endzone/database/schema/schema';
import type {
  FollowUpPlayView,
  LiveKickoff,
  LivePlayView,
} from '@endzone/league/services/backgroundGameSimulation/types';
import { backgroundGameSimulation } from '@endzone/league/testing/backgroundGameSimulation';
import { initTestDatabase } from '@endzone/league/testing/testDatabase';
import { oneGamePerWeek } from '@endzone/league/testing/weekGameTestHelpers';
import { eq } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

const GAMES = 6;
const onField = (yardLine: number) => Math.min(110, Math.max(-10, yardLine));

const snaps: {
  play: LivePlayView;
  followUps: FollowUpPlayView[];
  quarterAfter: number;
  gameOver: boolean;
}[] = [];
const openings: { kickoff: LiveKickoff; firstSnap: LivePlayView }[] = [];

beforeAll(async () => {
  const db = await initTestDatabase();
  const seasonId = (
    await db.select().from(seasons).where(eq(seasons.status, 'regular')).limit(1)
  )[0]!.id;
  const weekOne = (await oneGamePerWeek(seasonId, GAMES)).map((game) => game.id);

  for (const gameId of weekOne) {
    const { kickoff } = await backgroundGameSimulation.executeLiveOpeningKickoff(gameId, 'home');
    for (let i = 0; i < 400; i++) {
      const response = await backgroundGameSimulation.executeLivePlay(gameId, 'auto');
      if (i === 0) openings.push({ kickoff, firstSnap: response.play });
      snaps.push({
        play: response.play,
        followUps: response.followUps,
        quarterAfter: response.gameState.quarter,
        gameOver: response.gameState.isCompleted,
      });
      if (response.gameState.isCompleted) break;
    }
  }
}, 180_000);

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
      expect(play.path!.segments[0]!.from).toBeLessThanOrEqual(play.yardLine);
      expect(play.path!.segments[0]!.from).toBeGreaterThanOrEqual(onField(play.yardLine - 6));
    }
  });

  it("flies every pass thrown, caught or not, from the quarterback's drop behind the line", () => {
    const thrown = snaps
      .map(({ play }) => play)
      .filter((play) => ['incomplete', 'interception'].includes(play.result));

    expect(thrown.length).toBeGreaterThan(10);
    for (const play of thrown) {
      expect(play.path!.segments[0]).toMatchObject({
        kind: 'air',
        from: onField(play.yardLine - 6),
      });
    }
  });

  it("nets a punt's kick and return to the yards it gave up", () => {
    const punts = snaps.map(({ play }) => play).filter((play) => play.playType === 'punt');

    expect(punts.length).toBeGreaterThan(5);
    for (const punt of punts) {
      expect(punt.path!.segments[0]).toMatchObject({
        kind: 'kick',
        from: onField(punt.yardLine - 13),
      });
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
      if (kick.path!.segments[0]!.blocked === true) continue;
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

  it('kicks every extra point from the hold behind the 15 to the posts, wide to a side when missed, or only to the line when blocked', () => {
    const tries = snaps.flatMap(({ followUps }) =>
      followUps.filter((followUp) => followUp.playType === 'extra_point')
    );

    expect(tries.length).toBeGreaterThan(10);
    for (const kick of tries) {
      const [segment, ...rest] = kick.path!.segments;
      expect(rest).toHaveLength(0);
      if (kick.result === 'extra_point_blocked') {
        expect(segment).toMatchObject({ kind: 'kick', from: 78, to: 85, blocked: true });
        expect(segment!.side).toBeUndefined();
        continue;
      }
      expect(segment).toMatchObject({ kind: 'kick', from: 78, to: 110 });
      expect(segment!.blocked).toBeUndefined();
      if (kick.result === 'extra_point_good') expect(segment!.side).toBeUndefined();
      else expect(['left', 'right']).toContain(segment!.side);
    }
  });

  it('carries every good two-point try across the goal line and draws no failed one', () => {
    const tries = snaps.flatMap(({ followUps }) =>
      followUps.filter((followUp) => followUp.playType === 'two_point_conversion')
    );

    for (const attempt of tries) {
      expect(attempt.path).toEqual(
        attempt.result === 'two_point_good'
          ? { segments: [{ kind: 'ground', from: 98, to: 100, team: 'offense' }] }
          : null
      );
    }
  });

  it('runs every kickoff return to the line the receiving team snaps from', () => {
    const returned = snaps.flatMap(({ followUps, gameOver }, i) => {
      const kickoff = followUps.at(-1);
      const next = gameOver ? undefined : snaps[i + 1]?.play;
      return kickoff?.playType === 'kickoff' && kickoff.result === 'kickoff' && next
        ? [{ kickoff, next }]
        : [];
    });

    expect(returned.length).toBeGreaterThan(5);
    for (const { kickoff, next } of returned) {
      expect(next.offense).not.toBe(kickoff.team);
      expect(100 - kickoff.path!.segments.at(-1)!.to).toBe(next.yardLine);
    }
  });

  it('kicks the opening kickoff from the 35 to where the first snap is', () => {
    expect(openings).toHaveLength(GAMES);
    for (const { kickoff, firstSnap } of openings) {
      const [kick, ...rest] = kickoff.path.segments;
      expect(kick).toMatchObject({
        kind: 'kick',
        from: 35,
        to: onField(35 + kickoff.kickDistance),
      });
      if (kickoff.isTouchback) expect(rest).toHaveLength(0);
      else expect(100 - rest.at(-1)!.to).toBe(firstSnap.yardLine);
    }
  });
});
