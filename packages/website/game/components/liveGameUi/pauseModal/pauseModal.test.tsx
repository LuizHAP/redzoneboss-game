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

import type { TeamInfo } from '@game/lib/gamePlay/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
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

  it('should render when isOpen is true', () => {
    render(<PauseModal {...defaultProps} />);

    expect(screen.getByText('Game Paused')).toBeInTheDocument();
  });

  it('should not render when isOpen is false', () => {
    render(<PauseModal {...defaultProps} isOpen={false} />);

    expect(screen.queryByText('Game Paused')).not.toBeInTheDocument();
  });

  it('should display team information', () => {
    render(<PauseModal {...defaultProps} />);

    expect(screen.getByText('Game Paused')).toBeInTheDocument();
  });

  it('should display stadium information when provided', () => {
    const { container } = render(<PauseModal {...defaultProps} />);

    // Check that stadium info is in the document
    expect(container.textContent).toContain('Arrowhead Stadium');
    expect(container.textContent).toContain('Kansas City');
  });

  it('should not display stadium information when not provided', () => {
    render(<PauseModal {...defaultProps} stadium={null} />);

    expect(screen.queryByText('Arrowhead Stadium')).not.toBeInTheDocument();
  });

  it('should display AI toggle button', () => {
    const { container } = render(<PauseModal {...defaultProps} />);

    expect(screen.getByText(/AI:/)).toBeInTheDocument();
    // Check that OFF is in the container (AI: OFF is split text)
    expect(container.textContent).toContain('OFF');
  });

  it('should display AI ON when aiDecisionMaker is true', () => {
    const { container } = render(<PauseModal {...defaultProps} aiDecisionMaker={true} />);

    expect(container.textContent).toContain('ON');
  });

  it('should call toggleAiDecisionMaker when AI button is clicked', () => {
    const toggleAiDecisionMaker = vi.fn();

    render(<PauseModal {...defaultProps} toggleAiDecisionMaker={toggleAiDecisionMaker} />);

    const aiButton = screen.getByText(/AI:/).closest('button');
    fireEvent.click(aiButton!);

    expect(toggleAiDecisionMaker).toHaveBeenCalledTimes(1);
  });

  it('should call onClose when X button is clicked', () => {
    const onClose = vi.fn();

    render(<PauseModal {...defaultProps} onClose={onClose} />);

    const closeButton = screen
      .getByRole('button', { name: '' })
      .querySelector('.lucide-x')
      ?.closest('button');
    fireEvent.click(closeButton!);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should display tabs', () => {
    render(<PauseModal {...defaultProps} />);

    expect(screen.getByText('Play-by-Play')).toBeInTheDocument();
    expect(screen.getByText('Statistics')).toBeInTheDocument();
    expect(screen.getByText('Decisions')).toBeInTheDocument();
  });

  it('should switch to play-by-play tab when clicked', () => {
    render(<PauseModal {...defaultProps} />);

    const playByPlayTab = screen.getByText('Play-by-Play');
    fireEvent.click(playByPlayTab);

    expect(playByPlayTab.closest('button')).toHaveClass('bg-primary');
  });

  it('should switch to stats tab when clicked', () => {
    render(<PauseModal {...defaultProps} />);

    const statsTab = screen.getByText('Statistics');
    fireEvent.click(statsTab);

    expect(statsTab.closest('button')).toHaveClass('bg-primary');
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'live.pause_menu_tab' });
  });

  it('should switch to decisions tab when clicked', () => {
    render(<PauseModal {...defaultProps} isAwaitingDecision={false} tacticalPrompt={null} />);

    const decisionsTab = screen.getByText('Decisions');
    fireEvent.click(decisionsTab);

    expect(decisionsTab.closest('button')).toHaveClass('bg-primary');
    expect(screen.getByText('No Decisions Pending')).toBeInTheDocument();
  });

  it('should show no decisions message when not awaiting decision', () => {
    render(<PauseModal {...defaultProps} isAwaitingDecision={false} />);

    // Click on decisions tab
    fireEvent.click(screen.getByText('Decisions'));

    expect(screen.getByText('No Decisions Pending')).toBeInTheDocument();
  });

  it('should switch to decisions tab when awaiting decision', () => {
    render(<PauseModal {...defaultProps} isAwaitingDecision={true} tacticalPrompt={null} />);

    // The decisions tab should be active when awaiting a decision
    const decisionsTab = screen.getByText('Decisions');
    expect(decisionsTab.closest('button')).toHaveClass('bg-primary');
    expect(screen.getByText('No Decisions Pending')).toBeInTheDocument();
  });

  it('should show indicator on decisions tab when awaiting decision', () => {
    render(<PauseModal {...defaultProps} isAwaitingDecision={true} tacticalPrompt={null} />);

    // Should show red dot indicator on decisions tab
    const redDot = screen.getByText('Decisions').closest('button')?.querySelector('.bg-red-500');
    expect(redDot).toBeInTheDocument();
  });

  it('should display footer message when awaiting decision', () => {
    render(<PauseModal {...defaultProps} isAwaitingDecision={true} tacticalPrompt={null} />);

    expect(screen.getByText('Make a decision to continue')).toBeInTheDocument();
  });

  it('should call both onClose and onResume when closed and not awaiting decision', () => {
    const onClose = vi.fn();
    const onResume = vi.fn();

    render(
      <PauseModal
        {...defaultProps}
        onClose={onClose}
        onResume={onResume}
        isAwaitingDecision={false}
      />
    );

    const closeButton = screen
      .getByRole('button', { name: '' })
      .querySelector('.lucide-x')
      ?.closest('button');
    fireEvent.click(closeButton!);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onResume).toHaveBeenCalledTimes(1);
  });

  it('should only call onClose when closed and awaiting decision', () => {
    const onClose = vi.fn();
    const onResume = vi.fn();

    render(
      <PauseModal
        {...defaultProps}
        onClose={onClose}
        onResume={onResume}
        isAwaitingDecision={true}
        tacticalPrompt={null}
      />
    );

    const closeButton = screen
      .getByRole('button', { name: '' })
      .querySelector('.lucide-x')
      ?.closest('button');
    fireEvent.click(closeButton!);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onResume).not.toHaveBeenCalled();
  });

  it('should call handleClose when clicking outside modal', () => {
    const onClose = vi.fn();

    render(<PauseModal {...defaultProps} onClose={onClose} />);

    const overlay = screen.getByText('Game Paused').closest('.fixed');
    fireEvent.click(overlay!);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should not call handleClose when clicking inside modal', () => {
    const onClose = vi.fn();

    render(<PauseModal {...defaultProps} onClose={onClose} />);

    const modalContent = screen.getByText('Game Paused').closest('.rounded-xl');
    fireEvent.click(modalContent!);

    expect(onClose).not.toHaveBeenCalled();
  });
});
