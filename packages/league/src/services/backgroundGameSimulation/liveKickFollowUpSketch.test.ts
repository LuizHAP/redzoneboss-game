import { describe, expect, it } from 'vitest';

import { liveKickFollowUpSketch } from './liveKickFollowUpSketch';
import { extraPointPathOf, kickoffPathOf } from './playPath';
import type { BackgroundGameWorker, FollowUpPlayView } from './types';
import { kickTestRoster } from '../../domains/playSketch/kickTestRoster';
import { positionAt } from '../../domains/playSketch/sketchKeys';
import type { KickInput } from '../../domains/playSketch/types';

function worker(followUps: number, possession: 'home' | 'away' = 'home') {
  return {
    gameId: 'game-1',
    playCount: 5,
    possession,
    yardLine: 40,
    sharedHomeRoster: kickTestRoster('tb'),
    sharedAwayRoster: kickTestRoster('atl'),
    followUps: Array.from({ length: followUps }, () => ({}) as FollowUpPlayView),
  } as unknown as BackgroundGameWorker;
}

const KICKOFF: KickInput = {
  kind: 'kickoff',
  kickDistance: 62,
  isTouchback: false,
  isReturnTouchdown: false,
  startingYardLine: 27,
};
const TRY: KickInput = { kind: 'extra_point', los: 85, result: 'good', kickerId: 'tb-k' };
const HOME_KICKS = { kicking: 'home', receiving: 'away' } as const;

describe('liveKickFollowUpSketch', () => {
  it('seeds each follow-up by its index and apart from the snap', () => {
    const first = liveKickFollowUpSketch(worker(0), KICKOFF, HOME_KICKS);
    expect(liveKickFollowUpSketch(worker(0), KICKOFF, HOME_KICKS)).toEqual(first);
    expect(liveKickFollowUpSketch(worker(1), KICKOFF, HOME_KICKS)).not.toEqual(first);
  });

  it("rolls the try's and the kickoff's jitter apart in one request", () => {
    const aTry = liveKickFollowUpSketch(worker(0), TRY, HOME_KICKS)!;
    const aKickoff = liveKickFollowUpSketch(worker(1), KICKOFF, HOME_KICKS)!;
    expect(aTry.players[0]!.keys).not.toEqual(aKickoff.players[0]!.keys);
  });

  it('draws the kickoff and the try where their ball paths do', () => {
    const kickoff = liveKickFollowUpSketch(worker(0), KICKOFF, HOME_KICKS)!;
    const path = kickoffPathOf(KICKOFF as Extract<KickInput, { kind: 'kickoff' }>);
    expect(positionAt(kickoff.ball, kickoff.air![1]).x).toBeCloseTo(path.segments[0]!.to, 1);
    expect(positionAt(kickoff.ball, kickoff.endT).x).toBeCloseTo(path.segments[1]!.to, 1);
    const aTry = liveKickFollowUpSketch(worker(0), TRY, HOME_KICKS)!;
    expect(positionAt(aTry.ball, aTry.air![1]).x).toBe(extraPointPathOf().segments[0]!.to);
  });

  it('takes the teams from the arguments, not from who has the ball', () => {
    const sketch = liveKickFollowUpSketch(worker(0, 'away'), KICKOFF, HOME_KICKS)!;
    expect(
      sketch.players.filter((p) => p.side === 'offense').every((p) => p.id.startsWith('tb-'))
    ).toBe(true);
    const flipped = liveKickFollowUpSketch(worker(0), KICKOFF, {
      kicking: 'away',
      receiving: 'home',
    })!;
    expect(
      flipped.players.filter((p) => p.side === 'offense').every((p) => p.id.startsWith('atl-'))
    ).toBe(true);
  });

  it('has none without rosters', () => {
    const none = { ...worker(0), sharedHomeRoster: undefined } as unknown as BackgroundGameWorker;
    expect(liveKickFollowUpSketch(none, KICKOFF, HOME_KICKS)).toBeNull();
  });
});
