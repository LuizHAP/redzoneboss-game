/**
 * GameFinalModal Component Tests
 */

import type { SimulationGameState, TeamSimulationStats } from '@endzone/shared/types/simulation';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { GameFinalModal } from './gameFinalModal';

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
  score: { home: 27, away: 13 },
} as unknown as SimulationGameState;

const homeTeamStats = {
  totalYards: 412,
  passingYards: 280,
  rushingYards: 132,
  possessions: 11,
  turnovers: 1,
  firstDowns: 22,
  punts: 3,
  fieldGoalsMade: 2,
  fieldGoalAttempts: 3,
} as unknown as TeamSimulationStats;

const awayTeamStats = {
  totalYards: 305,
  passingYards: 240,
  rushingYards: 65,
  possessions: 10,
  turnovers: 2,
  firstDowns: 16,
  punts: 5,
  fieldGoalsMade: 1,
  fieldGoalAttempts: 1,
} as unknown as TeamSimulationStats;

describe('GameFinalModal', () => {
  const defaultProps = {
    gameState,
    homeTeam,
    awayTeam,
    homeTeamStats,
    awayTeamStats,
    isAdvancing: false,
    advanceMessage: '',
    onContinue: vi.fn(),
  };

  it('renders the final score away-first', () => {
    render(<GameFinalModal {...defaultProps} />);

    expect(screen.getByText('Game Final')).toBeInTheDocument();
    expect(screen.getByText('13 - 27')).toBeInTheDocument();
  });

  it('renders both team abbreviations', () => {
    render(<GameFinalModal {...defaultProps} />);

    expect(screen.getAllByText('KC').length).toBeGreaterThan(0);
    expect(screen.getAllByText('LV').length).toBeGreaterThan(0);
  });

  it('renders each team total yardage and split', () => {
    const { container } = render(<GameFinalModal {...defaultProps} />);

    expect(container.textContent).toContain('412 YDS');
    expect(container.textContent).toContain('305 YDS');
    expect(container.textContent).toContain('280 PASS / 132 RUSH');
  });

  it('renders turnovers, first downs, punts, and field goals', () => {
    const { container } = render(<GameFinalModal {...defaultProps} />);

    expect(container.textContent).toContain('1 - 2'); // turnovers
    expect(container.textContent).toContain('22 - 16'); // first downs
    expect(container.textContent).toContain('3 - 5'); // punts
    expect(container.textContent).toContain('2/3 - 1/1'); // field goals
  });

  // A finished game reopened without a stored box score read 0 yards for both teams.
  it('leaves the stats out when the game has none, and keeps the score', () => {
    const { container } = render(
      <GameFinalModal {...defaultProps} homeTeamStats={null} awayTeamStats={null} />
    );

    expect(screen.getByText('13 - 27')).toBeInTheDocument();
    expect(container.textContent).not.toContain('YDS');
    expect(container.textContent).not.toContain('Turnovers');
  });

  it('calls onContinue when the continue button is clicked', () => {
    const onContinue = vi.fn();
    render(<GameFinalModal {...defaultProps} onContinue={onContinue} />);

    fireEvent.click(screen.getByRole('button', { name: 'Continue to Next Week' }));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('names its button with the label it is given', () => {
    render(<GameFinalModal {...defaultProps} continueLabel="Back to Central" />);

    expect(screen.getByRole('button', { name: 'Back to Central' })).toBeInTheDocument();
  });

  it('shows the actions it is given in place of the continue button', () => {
    render(<GameFinalModal {...defaultProps} actions={<a href="/signup">Criar conta</a>} />);

    expect(screen.getByRole('link', { name: 'Criar conta' })).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('13 - 27')).toBeInTheDocument();
  });

  it('disables the button and shows progress copy while advancing', () => {
    render(
      <GameFinalModal
        {...defaultProps}
        isAdvancing={true}
        advanceMessage="Simulating remaining games (1/3)..."
      />
    );

    expect(screen.getByText('Simulating remaining games (1/3)...')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeDisabled();
  });
});
