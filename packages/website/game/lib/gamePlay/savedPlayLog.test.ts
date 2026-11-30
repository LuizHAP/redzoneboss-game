import { describe, expect, it } from 'vitest';

import { playRowOf } from './playRow';
import type { SavedPlay } from './readLiveGame';
import { savedPlayLog } from './savedPlayLog';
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

const saved = (
  play: Partial<SavedPlay> &
    Pick<SavedPlay, 'time' | 'yardLine' | 'playType' | 'result' | 'description'>
): SavedPlay => ({
  quarter: 1,
  down: 1,
  distance: 10,
  yardsGained: 0,
  isScoring: false,
  teamId: 'ATL',
  ...play,
});

const plays = [
  saved({
    time: '15:00',
    yardLine: 25,
    playType: 'kickoff',
    result: 'kickoff',
    yardsGained: 27,
    teamId: 'CHI',
    description: 'CHI kicks it 65 yards, ATL return it 27 yards to their 25.',
  }),
  saved({
    time: '14:52',
    yardLine: 27,
    playType: 'pass',
    result: 'complete',
    yardsGained: 9,
    description: 'Penix completes short pass for 9 yards',
  }),
  saved({
    time: '9:10',
    down: 2,
    yardLine: 82,
    playType: 'run',
    result: 'touchdown',
    yardsGained: 18,
    isScoring: true,
    description: 'Robinson runs for 18 yards TOUCHDOWN!',
  }),
  saved({
    time: '9:04',
    down: 0,
    distance: 0,
    yardLine: 98,
    playType: 'extra_point',
    result: 'extra_point_good',
    isScoring: true,
    description: 'Koo extra point is GOOD!',
  }),
  saved({
    quarter: 2,
    time: '12:30',
    down: 3,
    distance: 6,
    yardLine: 40,
    playType: 'pass',
    result: 'interception',
    teamId: 'CHI',
    description: 'Williams pass intercepted',
  }),
];

// A game reopened in progress showed an empty play-by-play: its plays were only in the memory of
// the page that ran them.
describe('savedPlayLog', () => {
  it("reads the game's saved plays as the live play-by-play showed them", () => {
    const log = savedPlayLog('g1', plays, CHI, ATL);

    expect(log.map((event) => playRowOf(event, CHI, ATL))).toEqual([
      {
        clock: '15:00',
        situation: 'KICKOFF',
        tag: 'RET 27',
        tone: 'plain',
        team: 'home',
        description: 'CHI kicks it 65 yards, ATL return it 27 yards to their 25.',
      },
      {
        clock: '14:52',
        situation: '1ST & 10 · ATL 27',
        tag: '+9',
        tone: 'plain',
        team: 'away',
        description: 'Penix completes short pass for 9 yards',
      },
      {
        clock: '9:10',
        situation: '2ND & 10 · CHI 18',
        tag: 'TD',
        tone: 'plain',
        team: 'away',
        description: 'Robinson runs for 18 yards TOUCHDOWN!',
      },
      {
        clock: '9:04',
        situation: 'EXTRA POINT',
        tag: 'XP',
        tone: 'plain',
        team: 'away',
        description: 'Koo extra point is GOOD!',
      },
      {
        clock: '12:30',
        situation: '3RD & 6 · CHI 40',
        tag: 'INT',
        tone: 'plain',
        team: 'home',
        description: 'Williams pass intercepted',
      },
    ]);
    expect(log.map((event) => [event.quarter, event.eventType])).toEqual([
      [1, 'play'],
      [1, 'play'],
      [1, 'scoring'],
      [1, 'scoring'],
      [2, 'turnover'],
    ]);
    expect(log.map((event) => event.details.down)).toEqual([undefined, 1, 2, undefined, 3]);
  });

  it('rebuilds a saved blocked extra point with its text and the tag of a miss', () => {
    const tries = ['extra_point_good', 'extra_point_missed', 'extra_point_blocked'].map((result) =>
      saved({
        time: '9:04',
        down: 0,
        distance: 0,
        yardLine: 98,
        playType: 'extra_point',
        result,
        isScoring: result === 'extra_point_good',
        description: `Koo extra point ${{ extra_point_good: 'is GOOD!', extra_point_missed: 'is NO GOOD!', extra_point_blocked: 'is BLOCKED' }[result]}`,
      })
    );

    const rows = savedPlayLog('g1', tries, CHI, ATL).map((event) => playRowOf(event, CHI, ATL));

    expect(rows.map(({ tag, description }) => [tag, description])).toEqual([
      ['XP', 'Koo extra point is GOOD!'],
      ['NO GOOD', 'Koo extra point is NO GOOD!'],
      ['NO GOOD', 'Koo extra point is BLOCKED'],
    ]);
  });
});

describe('the injuries of a reopened game', () => {
  const plays = [
    saved({ time: '14:50', yardLine: 25, playType: 'run', result: 'gain', description: 'Run' }),
    saved({
      time: '14:10',
      yardLine: 30,
      playType: 'pass',
      result: 'complete',
      description: 'Pass',
    }),
  ];
  const hurt = {
    playerId: 'p1',
    playerName: 'A Player',
    side: 'away' as const,
    position: 'WR',
    injury: 'ankle',
    weeks: 2,
    afterPlay: 0,
  };

  it('puts the injury line after the play it came on', () => {
    const log = savedPlayLog('g1', plays, CHI, ATL, [hurt]);

    expect(log.map((event) => event.description)).toEqual([
      'Run',
      'A Player is hurt (ankle) and will not return.',
      'Pass',
    ]);
    expect(log[1]!.eventType).toBe('injury');
  });

  it('reads a game with none as before', () => {
    expect(savedPlayLog('g1', plays, CHI, ATL).map((event) => event.description)).toEqual([
      'Run',
      'Pass',
    ]);
  });
});
