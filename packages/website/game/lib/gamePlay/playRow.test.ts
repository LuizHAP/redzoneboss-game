import type { SimulationEvent } from '@endzone/shared/types/simulation';
import { describe, expect, it } from 'vitest';

import { injuryEventOf } from './backendPlayEvents';
import { playRowOf } from './playRow';
import type { TeamInfo } from './types';

const team = (id: string): TeamInfo => ({
  id,
  name: id,
  city: id,
  abbreviation: id,
  primaryColor: '#111111',
  secondaryColor: '#222222',
});
const CHI = team('CHI');
const ATL = team('ATL');

const event = (
  details: Record<string, unknown>,
  extra: Partial<SimulationEvent> = {}
): SimulationEvent => ({
  timestamp: 0,
  gameId: 'g1',
  quarter: 4,
  time: 'Q4 2:35 ATL',
  eventType: 'play',
  description: 'D. Harlan pass short right to T. Reyes for 9 yards.',
  details: {
    playType: 'pass',
    result: 'complete',
    yardsGained: 9,
    down: 1,
    distance: 10,
    yardLine: 27,
    offenseTeamId: 'ATL',
    highlight: null,
    ...details,
  },
  ...extra,
});
const row = (details: Record<string, unknown>, extra: Partial<SimulationEvent> = {}) =>
  playRowOf(event(details, extra), CHI, ATL);

// The play-by-play lived in the pause window and read "Q1 Q1 14:37 TB"
describe('playRowOf', () => {
  it("reads a snap's clock, its down and distance at its spot, its gain and its team", () => {
    expect(row({})).toEqual({
      clock: '2:35',
      situation: '1ST & 10 · ATL 27',
      tag: '+9',
      tone: 'plain',
      team: 'away',
      description: 'D. Harlan pass short right to T. Reyes for 9 yards.',
    });
  });

  it("names the spot on the defense's side of the field from the defense's goal", () => {
    expect(row({ yardLine: 62, distance: 10, down: 1 }).situation).toBe('1ST & 10 · CHI 38');
    expect(row({ yardLine: 92, distance: 8, down: 1 }).situation).toBe('1ST & GOAL · CHI 8');
  });

  it('tags a loss in red, a sack with its yards', () => {
    expect(row({ result: 'sack', isSack: true, yardsGained: -7 })).toMatchObject({
      tag: '−7',
      tone: 'loss',
    });
    expect(row({ playType: 'run', result: 'rush', yardsGained: -2 }).tag).toBe('−2');
  });

  it('tags what the play came to', () => {
    expect(row({ result: 'incomplete', yardsGained: 0 }).tag).toBe('INC');
    expect(row({ result: 'interception', yardsGained: 0 }).tag).toBe('INT');
    expect(row({ playType: 'run', result: 'fumble', yardsGained: 3 }).tag).toBe('FUM');
    expect(row({ result: 'touchdown', isScoring: true, yardsGained: 18 }).tag).toBe('TD');
    expect(row({ playType: 'field_goal', result: 'field_goal' }).tag).toBe('FG');
    expect(row({ playType: 'field_goal', result: 'missed' }).tag).toBe('NO GOOD');
    expect(row({ playType: 'punt', result: 'punt', yardsGained: -38 }).tag).toBe('PUNT');
    expect(row({ playType: 'kneel', result: 'kneel', yardsGained: -1 }).tag).toBe('KNEEL');
    expect(row({ playType: 'run', result: 'rush', yardsGained: 0 }).tag).toBe('0');
  });

  it('marks a highlight in amber', () => {
    expect(
      row({ yardsGained: 29, highlight: { kind: 'big_play', label: '+29 YARDS' } })
    ).toMatchObject({
      tag: '+29',
      tone: 'highlight',
    });
  });

  it('names a follow-up by its kind, with its result', () => {
    const followUp = (details: Record<string, unknown>) =>
      row(
        {
          down: undefined,
          distance: undefined,
          yardLine: undefined,
          yardsGained: undefined,
          ...details,
        },
        { time: 'Q4 0:38' }
      );

    expect(
      followUp({ playType: 'extra_point', result: 'extra_point_good', isScoring: true })
    ).toMatchObject({
      clock: '0:38',
      situation: 'EXTRA POINT',
      tag: 'XP',
    });
    expect(followUp({ playType: 'extra_point', result: 'extra_point_missed' }).tag).toBe('NO GOOD');
    expect(followUp({ playType: 'extra_point', result: 'extra_point_blocked' })).toMatchObject({
      situation: 'EXTRA POINT',
      tag: 'NO GOOD',
    });
    expect(
      followUp({ playType: 'two_point_conversion', result: 'two_point_good', isScoring: true })
    ).toMatchObject({
      situation: '2-PT TRY',
      tag: '2-PT',
    });
    expect(followUp({ playType: 'kickoff', result: 'touchback' })).toMatchObject({
      situation: 'KICKOFF',
      tag: 'TB',
    });
    expect(followUp({ playType: 'kickoff', result: 'kickoff', returnYards: 30 }).tag).toBe(
      'RET 30'
    );
    expect(followUp({ playType: 'kickoff', result: 'return_touchdown', isScoring: true }).tag).toBe(
      'TD'
    );
  });

  it('reads the opening kickoff, which carries no team, without a team', () => {
    expect(
      playRowOf(
        event(
          {
            playType: 'kickoff',
            result: 'return',
            returnYards: 27,
            offenseTeamId: undefined,
            down: undefined,
          },
          { time: '15:00', quarter: 1 }
        ),
        CHI,
        ATL
      )
    ).toMatchObject({ clock: '15:00', situation: 'KICKOFF', tag: 'RET 27', team: null });
  });
});

describe('an injury event', () => {
  const hurt = injuryEventOf(
    {
      playerId: 'p1',
      playerName: 'Chris Godwin Jr.',
      side: 'away',
      position: 'WR',
      injury: 'knee',
      weeks: null,
    },
    { quarter: 2, clock: '8:12' },
    'g1'
  );

  it('says who is hurt and with what, in an injury row with no yards tag', () => {
    expect(playRowOf(hurt, CHI, ATL)).toEqual({
      clock: '8:12',
      situation: '',
      tag: 'INJURY',
      tone: 'injury',
      team: 'away',
      description: 'Chris Godwin Jr. is hurt (knee) and will not return.',
    });
  });
});
