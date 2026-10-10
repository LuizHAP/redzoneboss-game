/**
 * GameFieldSection Component Tests
 */

import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { GameFieldSection } from './gameFieldSection';

import type { TeamInfo } from '@game/lib/gamePlay/types';

const homeTeam: TeamInfo = {
  id: 'team1',
  name: 'Kansas City Chiefs',
  city: 'Kansas City',
  abbreviation: 'KC',
  primaryColor: '#E31837',
  secondaryColor: '#000000',
};

const awayTeam: TeamInfo = {
  id: 'team2',
  name: 'Las Vegas Raiders',
  city: 'Las Vegas',
  abbreviation: 'LV',
  primaryColor: '#000000',
  secondaryColor: '#C4C9CC',
};

const gameState = {
  downAndDistance: { down: 2, distance: 7, lineOfScrimmage: 45, firstDownMarker: 52 },
  possession: { isHome: true },
  clock: { quarter: 3 },
} as unknown as SimulationGameState;

describe('GameFieldSection', () => {
  const defaultProps = {
    ceremonyPhase: 'none' as const,
    showField: false,
    gameState,
    homeTeam,
    awayTeam,
  };

  it('renders the stadium banner when a stadium is provided', () => {
    const { container } = render(
      <GameFieldSection
        {...defaultProps}
        stadium={{ id: 's1', name: 'Arrowhead Stadium', city: 'Kansas City' }}
      />
    );

    expect(container.textContent).toContain('Arrowhead Stadium');
    expect(container.textContent).toContain('Kansas City');
  });

  it('omits the stadium banner when no stadium is provided', () => {
    const { container } = render(<GameFieldSection {...defaultProps} stadium={null} />);

    expect(container.textContent).not.toContain('Arrowhead Stadium');
  });

  it('hides the field while the user has it toggled off', () => {
    const { container } = render(<GameFieldSection {...defaultProps} showField={false} />);

    // Field visualization renders yard markers; none should be present
    expect(container.textContent).not.toContain('LOS');
  });

  it('renders the field once the ceremony is over and the toggle is on', () => {
    const { container } = render(<GameFieldSection {...defaultProps} showField={true} />);

    expect(container.textContent).toContain('LOS');
  });

  // The live game had no highlights at all: the field only moved the ball between snaps.
  it("replays the last play's highlight on the field", () => {
    render(
      <GameFieldSection
        {...defaultProps}
        showField={true}
        highlights={[
          {
            kind: 'big_play',
            label: '+38 YARDS',
            quarter: 3,
            offenseIsHome: true,
            teamIsHome: true,
            path: { startYardLine: 45, yardsGained: 38 },
          },
        ]}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent('KC+38 YARDS');
    expect(screen.getByTestId('highlight-ball')).toBeInTheDocument();
  });

  it('shows the pre-game placeholder during the coin toss', () => {
    render(<GameFieldSection {...defaultProps} ceremonyPhase="coin_toss" showField={true} />);

    expect(screen.getByText('Game Starting Soon')).toBeInTheDocument();
    expect(screen.getByText('Coin Toss in Progress...')).toBeInTheDocument();
  });

  it('shows the kickoff placeholder copy while the kickoff resolves', () => {
    render(<GameFieldSection {...defaultProps} ceremonyPhase="kickoff_result" />);

    expect(screen.getByText('Preparing for Kickoff...')).toBeInTheDocument();
  });

  it('does not render the placeholder once the ceremony is done', () => {
    render(<GameFieldSection {...defaultProps} ceremonyPhase="none" />);

    expect(screen.queryByText('Game Starting Soon')).not.toBeInTheDocument();
  });
});
