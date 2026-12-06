/**
 * PauseModal Component Tests
 */

import type {
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  SimulationGameState,
} from '@endzone/shared/types/simulation';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { PauseModal } from './pauseModal';

import type { TacticalPrompt, TeamInfo } from '@game/lib/gamePlay/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

vi.mock('../playByPlayCommentary', () => ({
  PlayByPlayCommentary: () => <div data-testid="plays-content" />,
}));
vi.mock('../playerStatsPanel', () => ({
  PlayerStatsPanel: () => <div data-testid="stats-content" />,
}));
vi.mock('../tacticalPrompts', () => ({
  TacticalPrompts: () => <div data-testid="prompt-content" />,
}));

describe('PauseModal', () => {
  const mockHomeTeam: TeamInfo = {
    id: 'team1',
    name: 'Kansas City Chiefs',
    city: 'Kansas City',
    abbreviation: 'KC',
    primaryColor: '#E31837',
    secondaryColor: '#000000',
  };

  const mockAwayTeam: TeamInfo = {
    id: 'team2',
    name: 'Las Vegas Raiders',
    city: 'Las Vegas',
    abbreviation: 'LV',
    primaryColor: '#000000',
    secondaryColor: '#C4C9CC',
  };

  const mockPlays: SimulationEvent[] = [
    {
      timestamp: Date.now(),
      gameId: 'game1',
      quarter: 1,
      time: '15:00',
      eventType: 'play',
      description: 'Test play',
      details: {},
    },
  ];

  const mockHomeTeamStats: TeamSimulationStats = {
    teamId: 'team1',
    gameId: 'game1',
    totalPlays: 60,
    totalYards: 300,
    passingYards: 200,
    rushingYards: 100,
    passingAttempts: 35,
    passingCompletions: 22,
    passingTouchdowns: 2,
    rushingAttempts: 25,
    rushingTouchdowns: 1,
    receivingTouchdowns: 0,
    firstDowns: 15,
    thirdDownAttempts: 10,
    thirdDownConversions: 5,
    fourthDownAttempts: 2,
    fourthDownConversions: 1,
    redZoneAttempts: 3,
    redZoneTouchdowns: 2,
    redZoneFieldGoals: 1,
    turnovers: 1,
    penalties: 3,
    penaltyYards: 25,
    timeOfPossessionSeconds: 630,
    sacksAllowed: 2,
    sacksRecorded: 3,
    punts: 4,
    fieldGoalAttempts: 2,
    fieldGoalsMade: 1,
    possessions: 10,
    returnTouchdowns: 0,
  };

  const mockAwayTeamStats: TeamSimulationStats = {
    teamId: 'team2',
    gameId: 'game1',
    totalPlays: 55,
    totalYards: 250,
    passingYards: 180,
    rushingYards: 70,
    passingAttempts: 30,
    passingCompletions: 20,
    passingTouchdowns: 1,
    rushingAttempts: 25,
    rushingTouchdowns: 0,
    receivingTouchdowns: 1,
    firstDowns: 12,
    thirdDownAttempts: 9,
    thirdDownConversions: 4,
    fourthDownAttempts: 1,
    fourthDownConversions: 0,
    redZoneAttempts: 2,
    redZoneTouchdowns: 1,
    redZoneFieldGoals: 1,
    turnovers: 0,
    penalties: 2,
    penaltyYards: 15,
    timeOfPossessionSeconds: 870,
    sacksAllowed: 3,
    sacksRecorded: 2,
    punts: 5,
    fieldGoalAttempts: 1,
    fieldGoalsMade: 0,
    possessions: 10,
    returnTouchdowns: 0,
  };

  const mockPlayerStats: PlayerGameStats[] = [];

  const mockGameState: SimulationGameState = {
    gameId: 'game1',
    homeTeamId: 'team1',
    awayTeamId: 'team2',
    phase: 'normal_play',
    clock: {
      quarter: 2,
      timeRemaining: 450,
      playClockRemaining: 40,
      isRunning: true,
    },
    score: {
      home: 14,
      away: 10,
      homeByQuarter: [0, 7, 7, 0, 0],
      awayByQuarter: [0, 3, 7, 0, 0],
    },
    possession: {
      teamId: 'team1',
      isHome: true,
      driveNumber: 2,
      drivePlays: 5,
      driveYards: 35,
      driveStartTime: 120,
      driveStartYardLine: 25,
    },
    downAndDistance: {
      down: 1,
      distance: 10,
      lineOfScrimmage: 50,
      firstDownMarker: 60,
    },
    isKickoff: false,
    receivingTeamId: null,
    homeTimeouts: 3,
    awayTimeouts: 3,
    homeChallenges: 2,
    awayChallenges: 2,
  };

  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    onResume: vi.fn(),
    plays: mockPlays,
    homeTeam: mockHomeTeam,
    awayTeam: mockAwayTeam,
    homeTeamStats: mockHomeTeamStats,
    awayTeamStats: mockAwayTeamStats,
    playerStats: mockPlayerStats,
    isAwaitingDecision: false,
    tacticalPrompt: null,
    currentTeam: mockHomeTeam,
    gameState: mockGameState,
    onDecision: vi.fn(),
    stadium: { id: 'stadium1', name: 'Arrowhead Stadium', city: 'Kansas City' },
    aiDecisionMaker: false,
    toggleAiDecisionMaker: vi.fn(),
  };

  const prompt: TacticalPrompt = {
    type: 'fourth_down',
    message: '4th Down Decision',
    options: [{ id: 'punt', label: 'Punt' }],
  };

  const tabOf = (name: string) => screen.getByRole('tab', { name: new RegExp(name) });

  it('titles the dialog Pausa and shows the stadium', () => {
    render(<PauseModal {...defaultProps} />);

    expect(screen.getByRole('dialog', { name: 'Pausa' })).toBeInTheDocument();
    expect(screen.getByText(/Arrowhead Stadium/)).toBeInTheDocument();
    expect(screen.getByText(/Kansas City/)).toBeInTheDocument();
  });

  it('draws nothing when closed', () => {
    render(<PauseModal {...defaultProps} isOpen={false} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('omits the stadium line without a stadium', () => {
    render(<PauseModal {...defaultProps} stadium={null} />);

    expect(screen.queryByText(/Arrowhead Stadium/)).not.toBeInTheDocument();
  });

  it('names the three tabs in Portuguese', () => {
    render(<PauseModal {...defaultProps} />);

    expect(tabOf('Jogadas')).toBeInTheDocument();
    expect(tabOf('Estatísticas')).toBeInTheDocument();
    expect(tabOf('Decisões')).toBeInTheDocument();
  });

  it('opens on Estatísticas without a pending decision', () => {
    render(<PauseModal {...defaultProps} />);

    expect(tabOf('Estatísticas')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('stats-content')).toBeInTheDocument();
  });

  it('opens on Decisões for a pending decision and shows the prompt', () => {
    render(<PauseModal {...defaultProps} isAwaitingDecision tacticalPrompt={prompt} />);

    expect(tabOf('Decisões')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('prompt-content')).toBeInTheDocument();
    expect(tabOf('Decisões').querySelector('[data-testid="decision-dot"]')).toBeInTheDocument();
  });

  it('shows each tab its own content and sends the tab event', () => {
    render(<PauseModal {...defaultProps} />);

    fireEvent.click(tabOf('Jogadas'));
    expect(screen.getByTestId('plays-content')).toBeInTheDocument();
    expect(screen.queryByTestId('stats-content')).not.toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'live.pause_menu_tab' });
  });

  it('explains the empty Decisões tab in Portuguese', () => {
    render(<PauseModal {...defaultProps} />);

    fireEvent.click(tabOf('Decisões'));

    expect(screen.getByText('Nenhuma decisão pendente')).toBeInTheDocument();
    expect(
      screen.getByText('As decisões de 4ª descida aparecem aqui quando precisam de você')
    ).toBeInTheDocument();
  });

  it('flips IA decide through toggleAiDecisionMaker', () => {
    const toggleAiDecisionMaker = vi.fn();
    render(<PauseModal {...defaultProps} toggleAiDecisionMaker={toggleAiDecisionMaker} />);

    const ia = screen.getByRole('button', { name: /IA decide/ });
    expect(ia).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(ia);

    expect(toggleAiDecisionMaker).toHaveBeenCalledTimes(1);
  });

  it('shows IA decide on when the coach decides', () => {
    render(<PauseModal {...defaultProps} aiDecisionMaker />);

    expect(screen.getByRole('button', { name: /IA decide/ })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('keeps the aggressiveness slot above the tabs on every tab', () => {
    render(<PauseModal {...defaultProps} aggressivenessSlot={<p>slot-content</p>} />);

    const slot = screen.getByText('slot-content');
    expect(slot.compareDocumentPosition(screen.getByRole('tablist'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    fireEvent.click(tabOf('Jogadas'));
    expect(screen.getByText('slot-content')).toBeInTheDocument();
  });

  it('closes and resumes from the close button', () => {
    const onClose = vi.fn();
    const onResume = vi.fn();
    render(<PauseModal {...defaultProps} onClose={onClose} onResume={onResume} />);

    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao jogo' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it('closes without resuming while a decision is pending', () => {
    const onClose = vi.fn();
    const onResume = vi.fn();
    render(
      <PauseModal
        {...defaultProps}
        onClose={onClose}
        onResume={onResume}
        isAwaitingDecision
        tacticalPrompt={prompt}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao jogo' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onResume).not.toHaveBeenCalled();
  });

  it('closes on a click outside but not inside', () => {
    const onClose = vi.fn();
    render(<PauseModal {...defaultProps} onClose={onClose} />);

    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('pause-overlay'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('tells how to go back, or to decide first', () => {
    const { rerender } = render(<PauseModal {...defaultProps} />);
    expect(screen.getByText(/para voltar ao jogo/)).toBeInTheDocument();

    rerender(<PauseModal {...defaultProps} isAwaitingDecision tacticalPrompt={prompt} />);
    expect(screen.getByText('Decida para continuar')).toBeInTheDocument();
  });

  it('keeps no English text of its own', () => {
    render(<PauseModal {...defaultProps} />);

    const text = screen.getByRole('dialog').textContent ?? '';
    for (const english of ['Game Paused', 'Play-by-Play', 'Statistics', 'Decisions', 'AI:']) {
      expect(text).not.toContain(english);
    }
  });
});
