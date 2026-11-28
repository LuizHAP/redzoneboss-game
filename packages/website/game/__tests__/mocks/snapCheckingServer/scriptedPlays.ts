import type { ScriptedPlay, Situation, SnapInput } from './types';

export const clockAt = (snap: number) => {
  const seconds = Math.max(60, 900 - 20 * (snap + 1));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

const ballTo = (situation: Situation, possession: 'home' | 'away', yardLine: number) => ({
  ...situation,
  possession,
  down: 1,
  distance: 10,
  yardLine,
});

const extraPointAndKickoff = [
  {
    playType: 'extra_point',
    result: 'good',
    description: 'Extra point is good',
    team: 'away',
    points: 1,
    scoringTeam: 'away',
    highlight: null,
  },
  {
    playType: 'kickoff',
    result: 'touchback',
    description: 'Kickoff, touchback',
    team: 'away',
    points: 0,
    highlight: null,
  },
];

/** The play a snap of the given kind answers, and the situation it leaves. */
export function scriptedPlay(kind: ScriptedPlay, input: SnapInput, snap: number, at: Situation) {
  const play = {
    quarter: 1,
    time: clockAt(snap - 1),
    down: 1,
    distance: 10,
    yardLine: 30,
    offense: 'away' as 'home' | 'away',
    points: 0,
    highlight: null as { kind: string; label: string } | null,
  };
  if (input.playType === 'field_goal') {
    return {
      play: {
        ...play,
        offense: 'home' as const,
        down: 4,
        distance: 5,
        yardLine: 70,
        playType: 'field_goal',
        result: 'field_goal_good',
        yardsGained: 0,
        points: 3,
        scoringTeam: 'home',
        description: '47-yard field goal is good',
        highlight: { kind: 'field_goal', label: '47-YARD FIELD GOAL' },
      },
      followUps: [],
      situation: { ...ballTo(at, 'away', 25), homeScore: at.homeScore + 3 },
    };
  }
  if (kind === 'fourthDown') {
    return {
      play: {
        ...play,
        offense: 'home' as const,
        down: 3,
        distance: 5,
        yardLine: 70,
        playType: 'pass',
        result: 'incomplete',
        yardsGained: 0,
        description: 'Pass incomplete',
      },
      followUps: [],
      situation: { ...at, possession: 'home' as const, down: 4, distance: 5, yardLine: 70 },
    };
  }
  if (kind === 'score') {
    return {
      play: {
        ...play,
        playType: 'pass',
        result: 'touchdown',
        yardsGained: 30,
        points: 6,
        scoringTeam: 'away',
        description: 'Touchdown pass',
        highlight: { kind: 'touchdown', label: 'TOUCHDOWN' },
      },
      followUps: extraPointAndKickoff,
      situation: { ...ballTo(at, 'home', 25), awayScore: at.awayScore + 7 },
    };
  }
  if (kind === 'kick') {
    return {
      play: {
        ...play,
        down: 4,
        distance: 8,
        playType: 'punt',
        result: 'punt',
        yardsGained: 45,
        description: 'Punt for 45 yards',
      },
      followUps: [],
      situation: ballTo(at, 'home', 20),
    };
  }
  const bigPlay = kind === 'highlight';
  return {
    play: {
      ...play,
      playType: bigPlay ? 'pass' : 'run',
      result: bigPlay ? 'complete' : 'rush',
      yardsGained: bigPlay ? 25 : 4,
      description: bigPlay ? 'Pass complete for 25 yards' : 'Runs for 4 yards',
      highlight: bigPlay ? { kind: 'big_play', label: '+25 YARDS' } : null,
    },
    followUps: [],
    situation: ballTo(at, 'away', 34),
  };
}

export function servedKickoffOf(receivingTeam: 'home' | 'away') {
  return {
    kickDistance: 65,
    returnYards: 0,
    isTouchback: true,
    isReturnTouchdown: false,
    startingYardLine: 30,
    kickingTeam: receivingTeam === 'home' ? 'away' : 'home',
    receivingTeam,
    description: 'Kickoff for a touchback.',
  };
}
