import { describe, expect, it } from 'vitest';

import { HIGHLIGHT_REPLAY_MS, fieldHighlightsOf, replayPause } from './fieldHighlights';
import type { FieldHighlight, LiveFollowUpPlay, LivePlay } from './types';

const highlight: FieldHighlight = {
  kind: 'interception',
  label: 'INTERCEPTION',
  quarter: 3,
  offenseIsHome: true,
  teamIsHome: false,
};

// At the fast speed the next play was snapped half a second after a touchdown, so a highlight
// could not be seen before the field moved on.
describe('replayPause', () => {
  it('holds the next snap while the field replays each highlight', () => {
    expect(replayPause('fast', [highlight, highlight])).toBe(2 * HIGHLIGHT_REPLAY_MS);
    expect(replayPause('detailed', [])).toBe(0);
  });

  it('does not hold a game being simulated instantly', () => {
    expect(replayPause('instant', [highlight])).toBe(0);
  });
});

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
    expect(labels(fieldHighlightsOf(snap({ quarter: 3, highlight: null }), [], after(4)))).toEqual([
      'END OF Q3',
    ]);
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
      result: 'good',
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

    expect(highlights.map(({ label, score }) => [label, score])).toEqual([
      ['TOUCHDOWN', { home: 13, away: 7 }],
      ['HALFTIME', { home: 14, away: 7 }],
      ['KICK RETURN TD', { home: 14, away: 13 }],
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
