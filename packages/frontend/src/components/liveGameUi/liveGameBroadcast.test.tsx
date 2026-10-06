/**
 * LiveGameBroadcast Component Tests
 *
 * First test for the orchestrator, added with the atomic cutover (Plan 04-07).
 * The five slice hooks are mocked so the screen mounts without a running game,
 * proving the post-flip orchestrator composes from the split contexts.
 * Deliberately asserts NO render counts — per D-03 render behavior is validated
 * by a manual React DevTools Profiler pass (Plan 04-08), not in the suite.
 */

import type { SimulationGameState } from '@endzone/shared/types/simulation';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { LiveGameBroadcast } from './liveGameBroadcast';

import type {
  GameStaticState,
  GameLiveState,
  GameUiState,
  GameActionsValue,
  TeamInfo,
} from '@/lib/gamePlay/types';

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
}));

// The composing provider owns the real engine; stub it to a pass-through so the
// mocked slice hooks below are what the tree reads.
vi.mock('@/lib/gamePlay/gamePlayProvider', () => ({
  GamePlayProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@/lib/gamePlay/gameStaticContext', () => ({
  useGameStatic: () => staticSlice,
}));
vi.mock('@/lib/gamePlay/gameLiveStateContext', () => ({
  useGameLiveState: () => liveSlice,
}));
vi.mock('@/lib/gamePlay/gamePlaysContext', () => ({
  useGamePlays: () => ({ plays: [] }),
}));
vi.mock('@/lib/gamePlay/gameUiStateContext', () => ({
  useGameUiState: () => uiSlice,
}));
vi.mock('@/lib/gamePlay/gameActionsContext', () => ({
  useGameActions: () => actions,
}));

const homeTeam: TeamInfo = {
  id: 'team-home',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};

const awayTeam: TeamInfo = {
  id: 'team-away',
  name: 'Colts',
  city: 'Indianapolis',
  abbreviation: 'IND',
  primaryColor: '#002C5F',
  secondaryColor: '#A2AAAD',
};

const gameState = {
  score: {
    home: 21,
    away: 14,
    homeByQuarter: [7, 7, 7, 0, 0],
    awayByQuarter: [0, 7, 7, 0, 0],
  },
  clock: { quarter: 3, timeRemaining: 420, playClockRemaining: 40, isRunning: true },
  possession: { isHome: true },
  downAndDistance: { down: 2, distance: 6, lineOfScrimmage: 45, firstDownMarker: 51 },
  homeTimeouts: 3,
  awayTimeouts: 2,
  phase: 'normal_play',
} as unknown as SimulationGameState;

const actions: GameActionsValue = {
  initializeGame: vi.fn().mockResolvedValue(undefined),
  handleCoinTossChoices: vi.fn(),
  startGame: vi.fn(),
  proceedToKickoff: vi.fn(),
  proceedToGamePlay: vi.fn(),
  pauseGame: vi.fn(),
  resumeGame: vi.fn(),
  playNextPlay: vi.fn(),
  setSimulationSpeed: vi.fn(),
  submitDecision: vi.fn(),
  resetGame: vi.fn(),
  simulateInstantly: vi.fn().mockResolvedValue(undefined),
  toggleAiDecisionMaker: vi.fn(),
};

let staticSlice: GameStaticState;
let liveSlice: GameLiveState;
let uiSlice: GameUiState;

const props = {
  gameId: 'game-1',
  homeTeam,
  awayTeam,
  stadium: { id: 'stadium-1', name: 'Lambeau Field', city: 'Green Bay' },
  userTeamId: 'team-home',
};

beforeEach(() => {
  vi.clearAllMocks();
  staticSlice = {
    gameId: 'game-1',
    homeTeam,
    awayTeam,
    userTeamId: 'team-home',
    backgroundGames: [],
    currentWeek: 4,
  };
  liveSlice = {
    gameState,
    homeTeamStats: null,
    awayTeamStats: null,
    playerStats: [],
    lastPlayOutcome: null,
    fieldHighlights: [],
  };
  uiSlice = {
    isPlaying: true,
    isPaused: false,
    isAwaitingDecision: false,
    tacticalPrompt: null,
    speed: 'fast',
    isLoading: false,
    error: null,
    playError: null,
    ceremonyPhase: 'none',
    coinTossResult: null,
    kickoffResult: null,
    isSimulatingInstantly: false,
    aiDecisionMaker: false,
  };
});

describe('LiveGameBroadcast', () => {
  it('renders on the split contexts without throwing', () => {
    render(<LiveGameBroadcast {...props} />);

    expect(screen.getByTestId('live-game-broadcast')).toBeInTheDocument();
  });

  it('composes the broadcast header', () => {
    render(<LiveGameBroadcast {...props} />);

    expect(screen.getByText('ENDZONE LIVE')).toBeInTheDocument();
    // isPlaying && !isPaused from the ui slice drives the LIVE badge
    expect(screen.getByText('LIVE')).toBeInTheDocument();
  });

  it('passes static-slice teams and live-slice score through to ScoreDisplay', () => {
    const { container } = render(<LiveGameBroadcast {...props} />);

    expect(container.textContent).toContain('Green Bay');
    expect(container.textContent).toContain('Indianapolis');
    expect(container.textContent).toContain('21');
    expect(container.textContent).toContain('14');
  });

  it('initializes the game from the actions slice on mount', () => {
    render(<LiveGameBroadcast {...props} />);

    expect(actions.initializeGame).toHaveBeenCalledWith('game-1', homeTeam, awayTeam, 'team-home');
  });

  it('renders the stadium banner from props', () => {
    const { container } = render(<LiveGameBroadcast {...props} />);

    expect(container.textContent).toContain('Lambeau Field');
  });

  it('shows the error state instead of the broadcast when the ui slice reports an error', () => {
    uiSlice = { ...uiSlice, error: 'Game not found' };

    render(<LiveGameBroadcast {...props} />);

    expect(screen.getByText('Error Loading Game')).toBeInTheDocument();
    expect(screen.getByText('Game not found')).toBeInTheDocument();
    expect(screen.queryByTestId('live-game-broadcast')).not.toBeInTheDocument();
  });

  it('renders the pre-game placeholder while the ceremony is running', () => {
    uiSlice = { ...uiSlice, ceremonyPhase: 'coin_toss', isPlaying: false };

    render(<LiveGameBroadcast {...props} />);

    expect(screen.getByText('Game Starting Soon')).toBeInTheDocument();
  });
});
