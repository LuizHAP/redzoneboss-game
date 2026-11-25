import type { PlayPath } from '@endzone/shared/types/playPath';
import { describe, expect, it } from 'vitest';

import { routineBadgeOfFollowUp, routineBadgeOfPlay } from './routineBadge';
import type { LiveFollowUpPlay, LivePlay } from './types';
import { wordLineText } from './wordLineText';

const play = (overrides: Partial<LivePlay>): LivePlay => ({
  quarter: 4,
  time: '2:35',
  down: 1,
  distance: 10,
  yardLine: 27,
  offense: 'away',
  playType: 'pass',
  result: 'complete',
  yardsGained: 9,
  description: '',
  points: 0,
  isFirstDown: false,
  isTurnover: false,
  isSack: false,
  highlight: null,
  ...overrides,
});

const followUp = (overrides: Partial<LiveFollowUpPlay>): LiveFollowUpPlay => ({
  playType: 'extra_point',
  result: 'extra_point_good',
  description: '',
  team: 'away',
  points: 1,
  highlight: null,
  ...overrides,
});

const kick = (to: number, back?: number): PlayPath => ({
  segments: [
    { kind: 'kick', from: 35, to, team: 'offense' },
    ...(back === undefined
      ? []
      : [{ kind: 'ground' as const, from: to, to: back, team: 'defense' as const }]),
  ],
});

/** The badge as it reads with the away team ATL and the home team CHI, and its color */
const read = (replay: ReturnType<typeof routineBadgeOfPlay>) =>
  replay && {
    text: wordLineText(replay.badge, (team) => (team === 'home' ? 'CHI' : 'ATL')),
    team: replay.team,
  };

// Only highlights were drawn on the field, so a routine play went by with no badge at all.
describe('routineBadgeOfPlay', () => {
  it("gives a gain the offense's yards, singular for one, with a true minus for a loss", () => {
    expect(read(routineBadgeOfPlay(play({})))).toEqual({ text: 'ATL +9 YARDS', team: 'away' });
    expect(read(routineBadgeOfPlay(play({ playType: 'run', yardsGained: 1 })))?.text).toBe(
      'ATL +1 YARD'
    );
    expect(read(routineBadgeOfPlay(play({ playType: 'run', yardsGained: -2 })))?.text).toBe(
      'ATL −2 YARDS'
    );
  });

  it('marks a first down', () => {
    expect(read(routineBadgeOfPlay(play({ yardsGained: 4, isFirstDown: true })))).toEqual({
      text: 'ATL +4 · FIRST DOWN',
      team: 'away',
    });
  });

  it('says a run stopped at the line gained nothing', () => {
    expect(read(routineBadgeOfPlay(play({ playType: 'run', yardsGained: 0 })))?.text).toBe(
      'ATL NO GAIN'
    );
  });

  it('writes an incomplete pass in neutral', () => {
    expect(read(routineBadgeOfPlay(play({ result: 'incomplete', yardsGained: 0 })))).toEqual({
      text: 'INCOMPLETE',
      team: null,
    });
  });

  it("writes a sack with the offense's loss, in the defense's color", () => {
    expect(
      read(routineBadgeOfPlay(play({ result: 'sack', isSack: true, yardsGained: -7 })))
    ).toEqual({ text: 'SACK · ATL −7', team: 'home' });
  });

  it("gives a punt run back the returner's yards, in the returner's color", () => {
    const punt = play({ playType: 'punt', result: 'punt', path: kick(82, 75) });
    expect(read(routineBadgeOfPlay(punt))).toEqual({ text: 'CHI RET 7', team: 'home' });
  });

  it('says whose ball a punt not run back is, and where', () => {
    const punt = play({ playType: 'punt', result: 'punt', path: kick(88) });
    expect(read(routineBadgeOfPlay(punt))).toEqual({ text: 'CHI BALL · OWN 12', team: 'home' });
  });

  it('calls a punt into the end zone a touchback, in neutral', () => {
    const punt = play({ playType: 'punt', result: 'punt', path: kick(110) });
    expect(read(routineBadgeOfPlay(punt))).toEqual({ text: 'TOUCHBACK', team: null });
  });

  it('draws no replay for a kneel or a spike', () => {
    expect(routineBadgeOfPlay(play({ playType: 'kneel', result: 'kneel' }))).toBeNull();
    expect(routineBadgeOfPlay(play({ playType: 'spike', result: 'spike' }))).toBeNull();
  });
});

describe('routineBadgeOfFollowUp', () => {
  it("gives a kickoff run back the return and the returner's spot", () => {
    const kickoff = followUp({
      playType: 'kickoff',
      result: 'kickoff',
      team: 'home',
      path: kick(103, 73),
    });
    expect(read(routineBadgeOfFollowUp(kickoff))).toEqual({
      text: 'ATL RET 30 · OWN 27',
      team: 'away',
    });
  });

  it('calls a kickoff not run back a touchback', () => {
    const kickoff = followUp({ playType: 'kickoff', result: 'touchback', path: kick(106) });
    expect(read(routineBadgeOfFollowUp(kickoff))).toEqual({ text: 'TOUCHBACK', team: null });
  });

  it("writes a good extra point in the kicker's color, drawn at the posts", () => {
    const good = routineBadgeOfFollowUp(followUp({}));
    expect(read(good)).toEqual({ text: 'XP GOOD', team: 'away' });
    expect(good?.posts).toBe('good');
  });

  it('writes a missed extra point with the side it went, in neutral', () => {
    const wide = routineBadgeOfFollowUp(
      followUp({
        result: 'extra_point_missed',
        path: { segments: [{ kind: 'kick', from: 78, to: 110, team: 'offense', side: 'left' }] },
      })
    );
    expect(read(wide)).toEqual({ text: 'XP NO GOOD · WIDE LEFT', team: null });
    expect(wide?.posts).toBe('wide');
  });

  it('writes a blocked extra point in neutral, drawn at the line', () => {
    const blocked = routineBadgeOfFollowUp(
      followUp({
        result: 'extra_point_blocked',
        points: 0,
        path: { segments: [{ kind: 'kick', from: 78, to: 85, team: 'offense', blocked: true }] },
      })
    );
    expect(read(blocked)).toEqual({ text: 'XP BLOCKED', team: null });
    expect(blocked?.posts).toBe('blocked');
  });

  it('writes a failed two-point try in neutral', () => {
    const failed = followUp({
      playType: 'two_point_conversion',
      result: 'two_point_failed',
      path: null,
    });
    expect(read(routineBadgeOfFollowUp(failed))).toEqual({ text: '2-PT NO GOOD', team: null });
  });
});
