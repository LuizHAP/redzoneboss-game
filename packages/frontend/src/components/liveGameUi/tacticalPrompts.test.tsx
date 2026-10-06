import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { TacticalPrompts } from './tacticalPrompts';

import type { TeamInfo } from '@/lib/gamePlay/types';

const team = (abbreviation: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor: '#123456',
  secondaryColor: '#654321',
});

const fourthDownAt = (lineOfScrimmage: number): SimulationGameState => ({
  gameId: 'g1',
  homeTeamId: 'GB',
  awayTeamId: 'TEN',
  receivingTeamId: 'GB',
  phase: 'normal_play',
  score: { home: 7, away: 0, homeByQuarter: [7, 0, 0, 0, 0], awayByQuarter: [0, 0, 0, 0, 0] },
  possession: {
    teamId: 'GB',
    isHome: true,
    driveNumber: 3,
    drivePlays: 5,
    driveYards: 40,
    driveStartTime: 300,
    driveStartYardLine: 13,
  },
  downAndDistance: {
    down: 4,
    distance: 4,
    lineOfScrimmage,
    firstDownMarker: lineOfScrimmage + 4,
  },
  clock: { quarter: 1, timeRemaining: 101, playClockRemaining: 40, isRunning: false },
  homeTimeouts: 3,
  awayTimeouts: 3,
  homeChallenges: 2,
  awayChallenges: 2,
  isKickoff: false,
});

const decisionAt = (lineOfScrimmage: number) =>
  render(
    <TacticalPrompts
      prompt={{
        type: 'fourth_down',
        message: '4th Down Decision',
        options: [{ id: 'punt', label: 'Punt', description: 'Punt the ball' }],
      }}
      isAwaitingDecision
      onDecision={() => {}}
      currentTeam={team('GB')}
      homeTeam={team('GB')}
      awayTeam={team('TEN')}
      gameState={fourthDownAt(lineOfScrimmage)}
    />
  );

// The 4th-down panel showed "Ball On 53" and "Ball On 87": the offense's own yard line from
// 0 to 100 instead of a spot on the field.
describe('TacticalPrompts', () => {
  it('shows the ball on the side of the field it is on', () => {
    decisionAt(53);
    expect(screen.getByText('Opp 47')).toBeInTheDocument();
  });

  it("shows a ball in the offense's half on its own side", () => {
    decisionAt(31);
    expect(screen.getByText('Own 31')).toBeInTheDocument();
  });
});
