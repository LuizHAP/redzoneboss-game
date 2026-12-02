import { describe, expect, it } from 'vitest';

import { fieldHighlightsOf } from './fieldHighlights';
import type { FieldHighlight, LiveFollowUpPlay, LivePlay } from './types';

const snap = (play: Partial<LivePlay>): LivePlay => ({
  quarter: 2,
  time: '0:04',
  down: 1,
  distance: 10,
  yardLine: 30,
  offense: 'home',
  playType: 'pass',
  result: 'complete',
  yardsGained: 25,
  description: '',
  points: 0,
  isFirstDown: true,
  isTurnover: false,
  isSack: false,
  highlight: { kind: 'big_play', label: '+25 YARDS' },
  ...play,
});

describe('fieldHighlightsOf', () => {
  it('replays the path the server sent for the play', () => {
    const path = {
      segments: [
        { kind: 'air' as const, from: 30, to: 42, team: 'offense' as const },
        { kind: 'ground' as const, from: 42, to: 55, team: 'offense' as const },
      ],
    };

    expect(fieldHighlightsOf(snap({ path }), [])[0]?.path).toEqual(path);
  });

  it('tells the replay a sack from any other loss, for its star', () => {
    const sack = snap({ isSack: true, highlight: { kind: 'sack', label: 'SACK ON 3RD DOWN' } });

    expect(fieldHighlightsOf(sack, [])[0]?.isSack).toBe(true);
    expect(fieldHighlightsOf(snap({}), [])[0]?.isSack).toBeUndefined();
  });

  // GB's failed 4th down read "IND · TURNOVER ON DOWNS" in production (2026-10-22), as if IND had
  // lost the ball. The badge names the offense that failed; a takeaway, the team that took it.
  it('names the offense on a turnover on downs, and the defense on a takeaway', () => {
    const onDowns = snap({
      down: 4,
      isTurnover: true,
      isFirstDown: false,
      highlight: { kind: 'turnover_on_downs', label: 'TURNOVER ON DOWNS' },
    });
    const interception = snap({
      result: 'interception',
      isTurnover: true,
      highlight: { kind: 'interception', label: 'INTERCEPTED' },
    });

    expect(fieldHighlightsOf(onDowns, [])[0]?.teamIsHome).toBe(true);
    expect(fieldHighlightsOf(interception, [])[0]?.teamIsHome).toBe(false);
  });

  // The second half's opening kickoff took the quarter of the snap before it, the second's, and its
  // replay pointed the first half's way.
  it('replays a follow-up in the quarter it ran in', () => {
    const kickoff: LiveFollowUpPlay = {
      playType: 'kickoff',
      result: 'return_touchdown',
      description: '',
      team: 'away',
      points: 6,
      scoringTeam: 'home',
      highlight: { kind: 'return_touchdown', label: 'KICK RETURN TD' },
      quarter: 3,
      path: {
        segments: [
          { kind: 'kick', from: 35, to: 97, team: 'offense' },
          { kind: 'ground', from: 97, to: -5, team: 'defense' },
        ],
      },
    };

    const replayed = fieldHighlightsOf(snap({}), [kickoff])[1];

    expect(replayed?.quarter).toBe(3);
    expect(replayed?.path).toEqual(kickoff.path);
  });
});

// Nothing on the field marked the end of a quarter, and a field goal that won the game late looked
// like any other.
describe('fieldHighlightsOf, the moments between plays', () => {
  const after = (quarter: number, homeScore = 0, awayScore = 0, isFinal = false) => ({
    quarter,
    homeScore,
    awayScore,
    time: isFinal ? '0:00' : '0:30',
    isFinal,
  });
  const labels = (highlights: FieldHighlight[]) => highlights.map(({ label }) => label);

  it('ends the quarter after the play that ran its clock out', () => {
    const highlights = fieldHighlightsOf(snap({ quarter: 1 }), [], after(2));

    expect(labels(highlights)).toEqual(['+25 YARDS', 'END OF Q1']);
    expect(highlights[1]).toMatchObject({ kind: 'end_of_quarter', quarter: 1 });
    expect(
      fieldHighlightsOf(snap({ quarter: 3, highlight: null }), [], after(4)).map(({ kind }) => kind)
    ).toEqual(['routine', 'end_of_quarter']);
  });

  it("calls the second quarter's end halftime, before the second half's kickoff", () => {
    const kickoff: LiveFollowUpPlay = {
      playType: 'kickoff',
      result: 'return_touchdown',
      description: '',
      team: 'home',
      points: 6,
      scoringTeam: 'away',
      highlight: { kind: 'return_touchdown', label: 'KICK RETURN TD' },
      quarter: 3,
    };

    expect(labels(fieldHighlightsOf(snap({ quarter: 2 }), [kickoff], after(3)))).toEqual([
      '+25 YARDS',
      'HALFTIME',
      'KICK RETURN TD',
    ]);
  });

  it('ends no quarter within one, nor the fourth', () => {
    expect(labels(fieldHighlightsOf(snap({ quarter: 2 }), [], after(2)))).toEqual(['+25 YARDS']);
    expect(labels(fieldHighlightsOf(snap({ quarter: 4 }), [], after(5)))).toEqual(['+25 YARDS']);
  });

  const kick = (made: boolean, quarter: number, time: string) =>
    snap({
      quarter,
      time,
      offense: 'away',
      playType: 'field_goal',
      result: made ? 'field_goal' : 'missed',
      points: made ? 3 : 0,
      ...(made ? { scoringTeam: 'away' as const } : {}),
      highlight: made
        ? { kind: 'field_goal', label: '47-YARD FIELD GOAL' }
        : { kind: 'missed_field_goal', label: 'MISSED 47-YARD FG' },
    });
  const decisive = (play: LivePlay, homeScore: number, awayScore: number) =>
    fieldHighlightsOf(play, [], after(play.quarter, homeScore, awayScore))[0]?.decisive !==
    undefined;

  it('calls a kick decisive when it ties or takes the lead in the last two minutes or overtime', () => {
    // The away team kicks; the scores are the server's after the kick
    expect(decisive(kick(true, 4, '1:30'), 17, 17)).toBe(true);
    expect(decisive(kick(true, 4, '0:03'), 17, 18)).toBe(true);
    expect(decisive(kick(true, 5, '6:00'), 17, 20)).toBe(true);
    expect(decisive(kick(false, 4, '0:40'), 20, 17)).toBe(true);
  });

  it('calls no kick decisive early, nor one that leaves the kicker behind or adds to a lead', () => {
    expect(decisive(kick(true, 4, '2:30'), 17, 17)).toBe(false);
    expect(decisive(kick(true, 3, '0:10'), 17, 17)).toBe(false);
    expect(decisive(kick(true, 4, '1:00'), 21, 20)).toBe(false);
    expect(decisive(kick(true, 4, '1:00'), 10, 17)).toBe(false);
    expect(decisive(kick(false, 4, '1:00'), 20, 16)).toBe(false);
  });

  it('keeps the score right after the kick, less what a follow-up scored after it', () => {
    const returnTouchdown: LiveFollowUpPlay = {
      playType: 'kickoff',
      result: 'return_touchdown',
      description: '',
      team: 'away',
      points: 6,
      scoringTeam: 'home',
      highlight: null,
    };
    const [highlight] = fieldHighlightsOf(
      kick(true, 4, '1:30'),
      [returnTouchdown],
      after(4, 23, 20)
    );

    expect(highlight?.decisive).toEqual({});
    expect(highlight?.score).toEqual({ home: 17, away: 20 });
  });

  it('keeps the clock when the kick ended the game', () => {
    const [highlight] = fieldHighlightsOf(kick(true, 4, '0:03'), [], after(4, 17, 20, true));

    expect(highlight?.decisive).toEqual({ endedGameAt: '0:00' });
  });

  // The big words' lines need the score at each moment: the touchdown before its try, the half's
  // end after it, the kickoff return after that.
  it('gives each highlight the score right after its own play, and the quarter its own end', () => {
    const tryKick: LiveFollowUpPlay = {
      playType: 'extra_point',
      result: 'extra_point_good',
      description: '',
      team: 'home',
      points: 1,
      scoringTeam: 'home',
      highlight: null,
    };
    const kickoff: LiveFollowUpPlay = {
      ...tryKick,
      playType: 'kickoff',
      result: 'return_touchdown',
      points: 6,
      scoringTeam: 'away',
      highlight: { kind: 'return_touchdown', label: 'KICK RETURN TD' },
      quarter: 3,
    };
    const touchdown = snap({
      points: 6,
      scoringTeam: 'home',
      highlight: { kind: 'touchdown', label: 'TOUCHDOWN' },
    });

    const highlights = fieldHighlightsOf(touchdown, [tryKick, kickoff], after(3, 14, 13));

    expect(highlights.map(({ kind, score }) => [kind, score])).toEqual([
      ['touchdown', { home: 13, away: 7 }],
      ['routine', { home: 14, away: 7 }],
      ['end_of_quarter', { home: 14, away: 7 }],
      ['return_touchdown', { home: 14, away: 13 }],
    ]);
  });
});

// The field showed the next play's line of scrimmage and first down while the last one replayed.
describe("fieldHighlightsOf, the snap's lines", () => {
  it('keeps the line of scrimmage and the first down the play was snapped at', () => {
    expect(fieldHighlightsOf(snap({ yardLine: 30, distance: 7 }), [])[0]?.snap).toEqual({
      lineOfScrimmage: 30,
      firstDownMarker: 37,
    });
    expect(fieldHighlightsOf(snap({ yardLine: 95, distance: 5 }), [])[0]?.snap).toEqual({
      lineOfScrimmage: 95,
      firstDownMarker: 100,
    });
  });

  it('draws no first down on a field goal or a punt, and a kickoff from its tee', () => {
    const fieldGoal = snap({
      yardLine: 70,
      playType: 'field_goal',
      highlight: { kind: 'field_goal', label: '47-YARD FIELD GOAL' },
    });
    const kickoff: LiveFollowUpPlay = {
      playType: 'kickoff',
      result: 'return_touchdown',
      description: '',
      team: 'away',
      points: 6,
      scoringTeam: 'home',
      highlight: { kind: 'return_touchdown', label: 'KICK RETURN TD' },
      path: {
        segments: [
          { kind: 'kick', from: 35, to: 97, team: 'offense' },
          { kind: 'ground', from: 97, to: -5, team: 'defense' },
        ],
      },
    };

    const [kick, returned] = fieldHighlightsOf(fieldGoal, [kickoff]);

    expect(kick?.snap).toEqual({ lineOfScrimmage: 70, firstDownMarker: null });
    expect(fieldHighlightsOf(snap({ playType: 'punt' }), [])[0]?.snap?.firstDownMarker).toBeNull();
    expect(returned?.snap).toEqual({ lineOfScrimmage: 35, firstDownMarker: null });
  });
});

// Only highlights reached the field, so most snaps, punts, kickoffs and extra points never showed.
describe('fieldHighlightsOf, every play on the field', () => {
  const routine = (play: Partial<LivePlay>) =>
    snap({ highlight: null, isFirstDown: false, ...play });
  const followUp = (play: Partial<LiveFollowUpPlay>): LiveFollowUpPlay => ({
    playType: 'kickoff',
    result: 'kickoff',
    description: '',
    team: 'home',
    points: 0,
    highlight: null,
    ...play,
  });

  it('replays a routine run quickly, with its badge, its path and its lines', () => {
    const run = routine({ playType: 'run', result: 'rush', yardLine: 30, yardsGained: 6 });

    expect(fieldHighlightsOf(run, [])).toEqual([
      {
        kind: 'routine',
        label: '',
        quarter: 2,
        offenseIsHome: true,
        teamIsHome: true,
        playType: 'run',
        path: { segments: [{ kind: 'ground', from: 30, to: 36, team: 'offense' }] },
        snap: { lineOfScrimmage: 30, firstDownMarker: 40 },
        routine: { badge: [{ team: 'home' }, ' +6 YARDS'], team: 'home' },
        caption: { description: '', offense: 'home' },
      },
    ]);
  });

  it('replays a touchdown, then its extra point from the 15, then the kickoff', () => {
    const touchdown = snap({
      points: 6,
      scoringTeam: 'home',
      highlight: { kind: 'touchdown', label: 'TOUCHDOWN' },
    });
    const extraPoint = followUp({
      playType: 'extra_point',
      result: 'extra_point_good',
      points: 1,
      scoringTeam: 'home',
      path: { segments: [{ kind: 'kick', from: 78, to: 110, team: 'offense' }] },
    });
    const kickoff = followUp({
      path: {
        segments: [
          { kind: 'kick', from: 35, to: 103, team: 'offense' },
          { kind: 'ground', from: 103, to: 73, team: 'defense' },
        ],
      },
    });

    const [, kick, returned] = fieldHighlightsOf(touchdown, [extraPoint, kickoff]);

    expect(kick).toMatchObject({
      kind: 'routine',
      snap: { lineOfScrimmage: 85, firstDownMarker: null },
      routine: { badge: ['XP GOOD'], team: 'home', posts: 'good' },
    });
    expect(returned).toMatchObject({
      kind: 'routine',
      offenseIsHome: true,
      snap: { lineOfScrimmage: 35, firstDownMarker: null },
      routine: { badge: [{ team: 'away' }, ' RET 30 · OWN 27'], team: 'away' },
    });
  });

  it('replays a blocked extra point as a routine highlight on the 85, with the score unchanged', () => {
    const touchdown = snap({
      points: 6,
      scoringTeam: 'home',
      highlight: { kind: 'touchdown', label: 'TOUCHDOWN' },
    });
    const blockedPath = {
      segments: [
        { kind: 'kick' as const, from: 78, to: 85, team: 'offense' as const, blocked: true },
      ],
    };
    const extraPoint = followUp({
      playType: 'extra_point',
      result: 'extra_point_blocked',
      points: 0,
      path: blockedPath,
    });

    const [, kick] = fieldHighlightsOf(touchdown, [extraPoint]);

    expect(kick).toMatchObject({
      kind: 'routine',
      path: blockedPath,
      snap: { lineOfScrimmage: 85, firstDownMarker: null },
      routine: { badge: ['XP BLOCKED'], team: null, posts: 'blocked' },
    });
  });

  it('replays a punt with its kick and return', () => {
    const path = {
      segments: [
        { kind: 'kick' as const, from: 30, to: 75, team: 'offense' as const },
        { kind: 'ground' as const, from: 75, to: 68, team: 'defense' as const },
      ],
    };
    const [punt] = fieldHighlightsOf(routine({ playType: 'punt', result: 'punt', path }), []);

    expect(punt).toMatchObject({ kind: 'routine', path, routine: { team: 'away' } });
  });

  it('keeps a failed two-point try on the 2, with nothing to draw', () => {
    const failed = followUp({
      playType: 'two_point_conversion',
      result: 'two_point_failed',
      path: null,
    });
    const [, attempt] = fieldHighlightsOf(snap({}), [failed]);

    expect(attempt).toMatchObject({ snap: { lineOfScrimmage: 98, firstDownMarker: null } });
    expect(attempt?.path).toBeUndefined();
  });

  it('replays nothing for a kneel', () => {
    expect(
      fieldHighlightsOf(routine({ playType: 'kneel', result: 'kneel', path: null }), [])
    ).toEqual([]);
  });

  it("replays the second half's kickoff in its own quarter", () => {
    const [, kickoff] = fieldHighlightsOf(snap({}), [followUp({ quarter: 3, path: null })]);

    expect(kickoff).toMatchObject({ kind: 'routine', quarter: 3 });
  });
});

// The caption under the field reads the play on the field; the replays carried no description
describe('fieldHighlightsOf, the caption of each replay', () => {
  it("gives every play and follow-up its description and the team that ran it, and a quarter's end none", () => {
    const touchdown = snap({
      quarter: 1,
      offense: 'away',
      description: 'Harlan pass to Reyes for 18 yards, TOUCHDOWN',
      points: 6,
      scoringTeam: 'away',
      highlight: { kind: 'touchdown', label: 'TOUCHDOWN' },
    });
    const extraPoint: LiveFollowUpPlay = {
      playType: 'extra_point',
      result: 'extra_point_good',
      description: 'Varga extra point is GOOD!',
      team: 'away',
      points: 1,
      scoringTeam: 'away',
      highlight: null,
    };
    const replays = fieldHighlightsOf(touchdown, [extraPoint], {
      quarter: 2,
      homeScore: 0,
      awayScore: 7,
      time: '15:00',
      isFinal: false,
    });

    expect(replays.map(({ caption }) => caption)).toEqual([
      { description: 'Harlan pass to Reyes for 18 yards, TOUCHDOWN', offense: 'away' },
      { description: 'Varga extra point is GOOD!', offense: 'away' },
      undefined,
    ]);
    expect(
      fieldHighlightsOf(snap({ highlight: null, description: 'Coleman runs for 4' }), [])[0]
        ?.caption
    ).toEqual({ description: 'Coleman runs for 4', offense: 'home' });
  });
});

describe("fieldHighlightsOf, the snap's players", () => {
  const sketch = {
    formation: 'shotgun' as const,
    alignment: 'nickel' as const,
    players: [],
    ball: [],
    air: null,
    hotId: null,
    named: [],
    endT: 0.95,
  };

  it('carries the sketch on the play, routine or highlight', () => {
    const routine = fieldHighlightsOf(snap({ playType: 'run', yardsGained: 4, sketch }), []);
    expect(routine[0]?.sketch).toBe(sketch);
    const big = fieldHighlightsOf(
      snap({
        playType: 'pass',
        yardsGained: 40,
        sketch,
        highlight: { kind: 'big_play', label: 'BIG PLAY' },
      }),
      []
    );
    expect(big[0]?.sketch).toBe(sketch);
  });

  it('leaves a play without a sketch as it was', () => {
    expect(
      fieldHighlightsOf(snap({ playType: 'run', yardsGained: 4 }), [])[0]?.sketch
    ).toBeUndefined();
  });
});

describe("fieldHighlightsOf, a kick's players", () => {
  const kickSketch = {
    formation: 'punt' as const,
    alignment: 'punt_return' as const,
    players: [],
    ball: [],
    air: [0.28, 0.62] as [number, number],
    hotId: null,
    named: [],
    endT: 0.95,
  };

  it('carries a punt and its type on the highlight, routine or in full', () => {
    const routine = fieldHighlightsOf(
      snap({
        playType: 'punt',
        result: 'punt',
        yardsGained: -37,
        sketch: kickSketch,
        highlight: null,
      }),
      []
    );
    expect(routine[0]).toMatchObject({ sketch: kickSketch, playType: 'punt' });
  });

  it('carries a field goal and its type on the highlight', () => {
    const goal = fieldHighlightsOf(
      snap({
        playType: 'field_goal',
        result: 'field_goal',
        yardsGained: 0,
        points: 3,
        scoringTeam: 'home',
        sketch: kickSketch,
        highlight: { kind: 'field_goal', label: '47-YARD FIELD GOAL' },
      }),
      []
    );
    expect(goal[0]).toMatchObject({ sketch: kickSketch, playType: 'field_goal' });
  });

  it('gives a run and a pass their own type too, for Replay', () => {
    expect(fieldHighlightsOf(snap({ playType: 'screen' }), [])[0]?.playType).toBe('screen');
  });
});
