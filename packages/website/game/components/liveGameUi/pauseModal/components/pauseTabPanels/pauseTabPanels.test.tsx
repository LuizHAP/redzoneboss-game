import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PauseTabPanels } from './pauseTabPanels';
import type { PauseTabPanelsProps } from '../../types';

vi.mock('../../../playByPlayCommentary', () => ({
  PlayByPlayCommentary: () => <div data-testid="plays-content" />,
}));
vi.mock('../../../playerStatsPanel', () => ({
  PlayerStatsPanel: () => <div data-testid="stats-content" />,
}));
vi.mock('../../../tacticalPrompts', () => ({
  TacticalPrompts: () => <div data-testid="prompt-content" />,
}));

const team = {
  id: 't',
  name: 'T',
  city: 'C',
  abbreviation: 'T',
  primaryColor: '#111111',
  secondaryColor: '#222222',
};

const base: PauseTabPanelsProps = {
  activeTab: 'stats',
  plays: [],
  homeTeam: team,
  awayTeam: team,
  homeTeamStats: null,
  awayTeamStats: null,
  playerStats: [],
  isAwaitingDecision: false,
  tacticalPrompt: null,
  currentTeam: team,
  gameState: null,
  onDecision: vi.fn(),
  onClose: vi.fn(),
  aiDecisionMaker: false,
  toggleAiDecisionMaker: vi.fn(),
};

describe('PauseTabPanels', () => {
  it('mounts only the active tab', () => {
    const { rerender } = render(<PauseTabPanels {...base} activeTab="stats" />);
    expect(screen.getByRole('tabpanel')).toBeInTheDocument();
    expect(screen.getByTestId('stats-content')).toBeInTheDocument();
    expect(screen.queryByTestId('plays-content')).not.toBeInTheDocument();

    rerender(<PauseTabPanels {...base} activeTab="play-by-play" />);
    expect(screen.getByTestId('plays-content')).toBeInTheDocument();
    expect(screen.queryByTestId('stats-content')).not.toBeInTheDocument();
  });

  it('shows the prompt when a decision is pending', () => {
    render(
      <PauseTabPanels
        {...base}
        activeTab="decisions"
        isAwaitingDecision
        tacticalPrompt={{ type: 'fourth_down', message: 'm', options: [] }}
      />
    );

    expect(screen.getByTestId('prompt-content')).toBeInTheDocument();
  });

  it('shows the Portuguese empty state otherwise', () => {
    render(<PauseTabPanels {...base} activeTab="decisions" />);

    expect(screen.getByText('Nenhuma decisão pendente')).toBeInTheDocument();
    expect(screen.queryByTestId('prompt-content')).not.toBeInTheDocument();
  });
});
