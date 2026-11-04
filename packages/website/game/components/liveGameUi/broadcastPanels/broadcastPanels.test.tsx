import type { SimulationEvent, SimulationGameState } from '@endzone/shared/types/simulation';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BroadcastPanels } from './broadcastPanels';

import type { TeamInfo } from '@game/lib/gamePlay/types';

const team = (abbreviation: string, primaryColor: string): TeamInfo => ({
  id: abbreviation,
  name: abbreviation,
  city: abbreviation,
  abbreviation,
  primaryColor,
  secondaryColor: '#ffffff',
});
const CHI = team('CHI', '#C83803');
const ATL = team('ATL', '#A71930');

const KICKOFF: SimulationEvent = {
  timestamp: 0,
  gameId: 'g1',
  quarter: 4,
  time: 'Q4 2:41',
  eventType: 'play',
  description: 'CHI kicks off, ATL returns it 30 yards.',
  details: { playType: 'kickoff', result: 'return', points: 0, returnYards: 30 },
};
const PASS: SimulationEvent = {
  timestamp: 0,
  gameId: 'g1',
  quarter: 4,
  time: 'Q4 2:35 ATL',
  eventType: 'play',
  description: 'Harlan pass to Reyes for 9 yards.',
  details: {
    playType: 'pass',
    result: 'complete',
    yardsGained: 9,
    down: 1,
    distance: 10,
    yardLine: 27,
    offenseTeamId: 'ATL',
  },
};

const state = {
  clock: { quarter: 4, timeRemaining: 149, playClockRemaining: 40, isRunning: true },
  possession: { teamId: 'ATL', isHome: false },
} as unknown as SimulationGameState;

const panels = () =>
  render(
    <BroadcastPanels
      plays={[KICKOFF, PASS]}
      gameState={state}
      homeTeam={CHI}
      awayTeam={ATL}
      caption={null}
      homeTeamStats={null}
      awayTeamStats={null}
    />
  );

// The page showed the score and the field, and the game's story only in the pause window
describe('BroadcastPanels', () => {
  it("counts the drive of the team with the ball from the game's plays", () => {
    panels();

    expect(screen.getByRole('heading', { name: /ATL DRIVE$/ })).toBeInTheDocument();
    expect(screen.getByTestId('drive-plays')).toHaveTextContent('1');
    expect(screen.getByTestId('drive-yards')).toHaveTextContent('9');
    expect(screen.getByTestId('drive-time')).toHaveTextContent('0:06');
  });

  // After Sim to End the drive ran from its first snap to the game's 0:00: "58:54"
  it("stops a finished game's drive at the log's last play", () => {
    const finished = {
      ...state,
      phase: 'game_over',
      clock: { quarter: 4, timeRemaining: 0, playClockRemaining: 0, isRunning: false },
    } as unknown as SimulationGameState;
    render(
      <BroadcastPanels
        plays={[KICKOFF, PASS, { ...PASS, time: 'Q4 2:09 ATL', description: 'Harlan for 4' }]}
        gameState={finished}
        homeTeam={CHI}
        awayTeam={ATL}
        caption={null}
        homeTeamStats={null}
        awayTeamStats={null}
      />
    );

    expect(screen.getByTestId('drive-plays')).toHaveTextContent('2');
    expect(screen.getByTestId('drive-time')).toHaveTextContent('0:26');
  });

  it('puts the play-by-play beside the drive and the totals, in one column on a phone', () => {
    panels();
    const grid = screen.getByTestId('broadcast-panels');

    expect(grid.className).toContain('grid-cols-[repeat(auto-fit,minmax(min(100%,340px),1fr))]');
    expect(grid.children[0]).toHaveAccessibleName('Play-by-play');
    expect(grid.children[1]!.children[0]).toHaveAccessibleName('Drive');
    expect(grid.children[1]!.children[1]).toHaveAccessibleName('Team stats');
  });
});
