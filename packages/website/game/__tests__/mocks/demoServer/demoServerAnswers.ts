import type { DemoFinishData, DemoKickoffData, DemoSnapData } from './types';

import type { DemoSituation } from '@game/lib/demoGame/types';

// Plain stand-ins for what the demo's actions answer, for tests of the browser's side.
export const demoSituationFor = (playCount: number, over: object = {}): DemoSituation =>
  ({
    homeScore: 0,
    awayScore: 0,
    quarter: 1,
    timeRemaining: 900 - 20 * playCount,
    down: 1,
    distance: 10,
    yardLine: 20,
    possession: 'home',
    playCount,
    isCompleted: false,
    ...over,
  }) as unknown as DemoSituation;

const gameState = (over: object = {}) => ({
  homeScore: 0,
  awayScore: 0,
  quarter: 1,
  timeRemaining: '15:00',
  down: 1,
  distance: 10,
  yardLine: 20,
  possession: 'home' as const,
  fieldPosition: 'Own 20',
  isCompleted: false,
  homeTimeouts: 3,
  awayTimeouts: 3,
  homeByQuarter: [0, 0, 0, 0, 0],
  awayByQuarter: [0, 0, 0, 0, 0],
  ...over,
});

export function kickedOffAnswer(): DemoKickoffData {
  return {
    kickoff: {
      kickDistance: 65,
      returnYards: 0,
      isTouchback: true,
      isReturnTouchdown: false,
      startingYardLine: 25,
      kickingTeam: 'away',
      receivingTeam: 'home',
      description: 'Touchback',
      highlight: null,
      path: null,
      sketch: null,
    },
    gameState: gameState(),
    nextSnap: 1,
    week: [],
    replayed: false,
    situation: demoSituationFor(1),
  } as unknown as DemoKickoffData;
}

export function playedAnswer(): DemoSnapData {
  return {
    play: {
      quarter: 1,
      time: '14:40',
      down: 1,
      distance: 10,
      yardLine: 20,
      offense: 'home',
      playType: 'run',
      result: 'rush',
      yardsGained: 4,
      description: 'Runs for 4 yards',
      points: 0,
      highlight: null,
      path: null,
      sketch: null,
      injuries: [],
    },
    followUps: [],
    gameState: gameState({ timeRemaining: '14:40' }),
    week: [],
    nextDown: { down: 2, distance: 6, yardLine: 24, possession: 'home', fieldPosition: 'Own 24' },
    nextSnap: 2,
    replayed: false,
    firstOfGame: false,
    situation: demoSituationFor(2),
  } as unknown as DemoSnapData;
}

export function finishedAnswer(): DemoFinishData {
  return {
    gameState: gameState({ timeRemaining: '0:00', isCompleted: true, homeScore: 10 }),
    nextSnap: 41,
    finishedNow: true,
    injuries: [],
    boxScore: null,
    situation: demoSituationFor(41, { isCompleted: true, timeRemaining: 0 }),
  } as unknown as DemoFinishData;
}
