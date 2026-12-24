/**
 * LiveGameBroadcast Component Tests
 *
 * First test for the orchestrator, added with the atomic cutover (Plan 04-07).
 * The five slice hooks are mocked so the screen mounts without a running game,
 * proving the post-flip orchestrator composes from the split contexts.
 * Deliberately asserts NO render counts — per D-03 render behavior is validated
 * by a manual React DevTools Profiler pass (Plan 04-08), not in the suite.
 */

import type { SimulationEvent, SimulationGameState } from '@endzone/shared/types/simulation';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { LiveGameBroadcast } from './liveGameBroadcast';

import { freshGame, served, setAggressiveness } from '@game/__tests__/mocks/gameActions';
import { router } from '@game/__tests__/mocks/nextNavigation';
import { SUMMARY_AFTER_FINAL_MS } from '@game/lib/gamePlay/finalHighlight';
import { ROUTINE_REPLAY_MS } from '@game/lib/gamePlay/replayLength';
import type {
  GameStaticState,
  GameLiveState,
  GameUiState,
  GameActionsValue,
  TeamInfo,
} from '@game/lib/gamePlay/types';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock(
  '@game/server/actions/games/setAggressiveness',
  () => import('@game/__tests__/mocks/gameActions')
);

// The composing provider owns the real engine; stub it to a pass-through so the
// mocked slice hooks below are what the tree reads.
vi.mock('@game/lib/gamePlay/gamePlayProvider', () => ({
  GamePlayProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('@game/lib/gamePlay/gameStaticContext', () => ({
  useGameStatic: () => staticSlice,
}));
vi.mock('@game/lib/gamePlay/gameLiveStateContext', () => ({
  useGameLiveState: () => liveSlice,
}));
vi.mock('@game/lib/gamePlay/gamePlaysContext', () => ({
  useGamePlays: () => ({ plays }),
}));
vi.mock('@game/lib/gamePlay/gameUiStateContext', () => ({
  useGameUiState: () => uiSlice,
}));
vi.mock('@game/lib/gamePlay/gameActionsContext', () => ({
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
  holdForReplay: vi.fn(),
  applyAggressiveness: vi.fn(),
  heldSnap: vi.fn(() => 12),
};

let staticSlice: GameStaticState;
let plays: SimulationEvent[];
let liveSlice: GameLiveState;
let uiSlice: GameUiState;

const props = {
  gameId: 'game-1',
  homeTeam,
  awayTeam,
  stadium: { id: 'stadium-1', name: 'Lambeau Field', city: 'Green Bay' },
  userTeamId: 'team-home',
  initialization: freshGame,
};

beforeEach(() => {
  vi.clearAllMocks();
  plays = [];
  staticSlice = {
    gameId: 'game-1',
    homeTeam,
    awayTeam,
    userTeamId: 'team-home',
    backgroundGames: [],
    currentWeek: 4,
    openedFinished: false,
  };
  liveSlice = {
    gameState,
    homeTeamStats: null,
    awayTeamStats: null,
    playerStats: [],
    lastPlayOutcome: null,
    fieldHighlights: [],
    aggressiveness: null,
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

  it('opens on the live strip with the week', () => {
    render(<LiveGameBroadcast {...props} />);

    expect(screen.getByTestId('broadcast-live-strip')).toHaveTextContent('LIVE · WEEK 4');
  });

  it('puts the away team on the scoreboard’s left and the home team on its right, with their scores', () => {
    render(<LiveGameBroadcast {...props} />);
    const left = within(screen.getByTestId('scoreboard-left'));
    const right = within(screen.getByTestId('scoreboard-right'));

    expect(left.getByText('COLTS')).toBeInTheDocument();
    expect(left.getByTestId('team-score')).toHaveTextContent('14');
    expect(right.getByText('PACKERS')).toBeInTheDocument();
    expect(right.getByTestId('team-score')).toHaveTextContent('21');
    expect(screen.getByTestId('down-chip')).toHaveTextContent('2ND & 6');
  });

  it("draws each team's level on the scoreboard from the live slice", () => {
    liveSlice = {
      ...liveSlice,
      aggressiveness: {
        home: { level: 'aggressive', fixed: true },
        away: { level: 'conservative', fixed: false },
      },
    };

    render(<LiveGameBroadcast {...props} />);

    expect(screen.getByTestId('aggressiveness-chip-home')).toHaveTextContent('Agressivo');
    expect(screen.getByTestId('aggressiveness-lock')).toBeInTheDocument();
    expect(screen.getByTestId('aggressiveness-chip-away')).toHaveTextContent('Conservador');
  });

  it('initializes the game from the actions slice on mount', () => {
    render(<LiveGameBroadcast {...props} />);

    expect(actions.initializeGame).toHaveBeenCalledWith(
      'game-1',
      homeTeam,
      awayTeam,
      'team-home',
      freshGame
    );
  });

  it('shows the error state instead of the broadcast when the ui slice reports an error', () => {
    uiSlice = { ...uiSlice, error: 'Game not found' };

    render(<LiveGameBroadcast {...props} />);

    expect(screen.getByText('Error Loading Game')).toBeInTheDocument();
    expect(screen.getByText('Game not found')).toBeInTheDocument();
    expect(screen.queryByTestId('live-game-broadcast')).not.toBeInTheDocument();
  });

  it('opens a fresh game on the coin toss on the field, drawn with no window and no button', () => {
    vi.mocked(actions.handleCoinTossChoices).mockClear();
    uiSlice = { ...uiSlice, ceremonyPhase: 'coin_toss', isPlaying: false, coinTossResult: null };

    render(<LiveGameBroadcast {...props} />);

    expect(screen.getByTestId('coin-toss-scene')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    for (const name of ['HEADS', 'TAILS', 'Continue to Kickoff', 'Start Game']) {
      expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
    }
    expect(actions.handleCoinTossChoices).toHaveBeenCalledWith(
      expect.objectContaining({ userCall: null, decision: 'defer' })
    );
  });

  // The final summary opened in the render that brought the last play, over its replay
  it('ends a live game with FINAL on the field, then the final summary', () => {
    vi.useFakeTimers();
    const kneel = {
      kind: 'routine' as const,
      label: '',
      quarter: 4,
      offenseIsHome: true,
      teamIsHome: true,
      routine: { badge: ['KNEEL'], team: 'home' as const },
      caption: { description: 'Jones kneels.', offense: 'home' as const },
    };
    const { rerender } = render(<LiveGameBroadcast {...props} />);
    liveSlice = {
      ...liveSlice,
      gameState: { ...gameState, phase: 'game_over' },
      fieldHighlights: [kneel],
    };
    uiSlice = { ...uiSlice, isPlaying: false };
    rerender(<LiveGameBroadcast {...props} />);
    const advance = (ms: number) =>
      act(() => {
        vi.advanceTimersByTime(ms);
      });

    expect(screen.queryByText('Game Final')).not.toBeInTheDocument();
    // A render comes at the end of each act, so the FINAL replay starts after the first step
    advance(ROUTINE_REPLAY_MS);
    advance(600);
    expect(screen.getByTestId('big-word')).toHaveTextContent('FINAL');
    expect(screen.queryByText('Game Final')).not.toBeInTheDocument();
    advance(SUMMARY_AFTER_FINAL_MS - 601);
    expect(screen.queryByText('Game Final')).not.toBeInTheDocument();
    advance(1);
    expect(screen.getByText('Game Final')).toBeInTheDocument();
    vi.useRealTimers();
  });

  // Reloading a finished game's page and pressing its summary's button closed the week.
  it('sends a game that was over when it opened back to HQ, closing nothing', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    staticSlice = { ...staticSlice, openedFinished: true };
    liveSlice = { ...liveSlice, gameState: { ...gameState, phase: 'game_over' } };
    uiSlice = { ...uiSlice, isPlaying: false };

    render(<LiveGameBroadcast {...props} />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Back to Central' }));
    });

    expect(router.push).toHaveBeenCalledWith('/play/dashboard');
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe('LiveGameBroadcast, a demo', () => {
  const finalActions = vi.fn((score: { home: number; away: number }) => (
    <a href="/play/signup">{`Criar conta ${score.home}-${score.away}`}</a>
  ));

  it('shows the final with the demo actions, and no way on to the next week', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    staticSlice = { ...staticSlice, openedFinished: true };
    liveSlice = { ...liveSlice, gameState: { ...gameState, phase: 'game_over' } };
    uiSlice = { ...uiSlice, isPlaying: false };

    render(<LiveGameBroadcast {...props} demo={{ finalActions }} />);

    expect(screen.getByRole('link', { name: 'Criar conta 21-14' })).toBeInTheDocument();
    expect(finalActions).toHaveBeenCalledWith({ home: 21, away: 14 });
    expect(
      screen.queryByRole('button', { name: /Continue to Next Week|Back to Central/ })
    ).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keeps Sim to End, unlike a watched game', () => {
    render(<LiveGameBroadcast {...props} demo={{ finalActions }} />);

    expect(screen.getByRole('button', { name: 'FAST SIM' })).toBeInTheDocument();
  });

  it('has no aggressiveness control in the pause menu, which the live game keeps', () => {
    liveSlice = {
      ...liveSlice,
      aggressiveness: {
        home: { level: 'balanced', fixed: false },
        away: { level: 'balanced', fixed: false },
      },
    };
    uiSlice = { ...uiSlice, isPaused: true };
    const demo = render(<LiveGameBroadcast {...props} demo={{ finalActions }} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('aggressiveness-control')).toBeNull();
    demo.unmount();

    render(<LiveGameBroadcast {...props} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByTestId('aggressiveness-control')).toBeInTheDocument();
  });
});

// The live game was its own layout: a header over a scoreboard, the field, a row of controls, a
// help banner; the Claude Design lays it out as a broadcast
describe('LiveGameBroadcast, the broadcast layout', () => {
  it('lays the page out as the design: the live strip, the scoreboard, the field card, the panels', () => {
    render(<LiveGameBroadcast {...props} />);
    const order = [
      'broadcast-live-strip',
      'broadcast-scoreboard',
      'broadcast-field-card',
      'broadcast-panels',
    ].map((id) => screen.getByTestId(id));

    for (let i = 1; i < order.length; i++) {
      expect(
        order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    }
    expect(screen.getByTestId('field-visualization')).toBeInTheDocument();
  });

  // Under the field, a laptop never showed it: the game sat paused in production (2026-10-22) with
  // the reason out of sight.
  it('says why the game stopped above the field, where the controls are', () => {
    uiSlice = { ...uiSlice, isPaused: true, playError: 'The server took too long to answer' };
    render(<LiveGameBroadcast {...props} />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('The server took too long to answer');
    expect(
      alert.compareDocumentPosition(screen.getByTestId('broadcast-field-card')) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });

  // The field and the list each read the play: the list lit the one the field had already left
  it('lights in the play-by-play the play the field is replaying', () => {
    const run = (description: string, yardsGained: number): SimulationEvent => ({
      timestamp: 0,
      gameId: 'game-1',
      quarter: 3,
      time: 'Q3 7:00 GB',
      eventType: 'play',
      description,
      details: {
        playType: 'run',
        result: 'rush',
        yardsGained,
        down: 1,
        distance: 10,
        yardLine: 40,
        offenseTeamId: 'team-home',
      },
    });
    plays = [run('Jones for 5 yards.', 5), run('Jones for 6 yards.', 6)];
    liveSlice = {
      ...liveSlice,
      fieldHighlights: [
        {
          kind: 'routine',
          label: '',
          quarter: 3,
          offenseIsHome: true,
          teamIsHome: true,
          path: { segments: [{ kind: 'ground', from: 40, to: 46, team: 'offense' }] },
          routine: { badge: [], team: 'home' },
          caption: { description: 'Jones for 6 yards.', offense: 'home' },
        },
      ],
    };
    render(<LiveGameBroadcast {...props} />);
    const [newest, older] = screen.getAllByTestId('play-row');

    expect(newest).toHaveTextContent('Jones for 6 yards.');
    expect(newest).toHaveAttribute('aria-current', 'true');
    expect(older).not.toHaveAttribute('aria-current');
  });

  it("fixes the coach's level from the pause menu, with the held snap, and hands the answer to the engine", async () => {
    const answer = {
      home: { level: 'aggressive' as const, fixed: true },
      away: { level: 'balanced' as const, fixed: false },
    };
    setAggressiveness.mockResolvedValue(
      served({ aggressiveness: answer, appliesFromNextPlay: true })
    );
    liveSlice = {
      ...liveSlice,
      aggressiveness: {
        home: { level: 'balanced', fixed: false },
        away: { level: 'balanced', fixed: false },
      },
    };
    uiSlice = { ...uiSlice, isPaused: true };
    render(<LiveGameBroadcast {...props} />);
    fireEvent.keyDown(window, { key: 'Escape' });

    fireEvent.click(
      within(screen.getByTestId('aggressiveness-control')).getByRole('radio', { name: 'Agressivo' })
    );

    await vi.waitFor(() => expect(actions.applyAggressiveness).toHaveBeenCalledWith(answer));
    expect(setAggressiveness).toHaveBeenCalledWith({
      gameId: 'game-1',
      choice: 'aggressive',
      snap: 12,
    });
    expect(screen.getByTestId('aggressiveness-note')).toBeInTheDocument();
  });

  it("sends one live_aggressiveness_changed with the quarter and the coach's score gap", async () => {
    setAggressiveness.mockResolvedValue(
      served({
        aggressiveness: {
          home: { level: 'aggressive', fixed: true },
          away: { level: 'balanced', fixed: false },
        },
        appliesFromNextPlay: false,
      })
    );
    liveSlice = {
      ...liveSlice,
      aggressiveness: {
        home: { level: 'balanced', fixed: false },
        away: { level: 'balanced', fixed: false },
      },
    };
    uiSlice = { ...uiSlice, isPaused: true };
    render(<LiveGameBroadcast {...props} />);
    fireEvent.keyDown(window, { key: 'Escape' });

    fireEvent.click(
      within(screen.getByTestId('aggressiveness-control')).getByRole('radio', { name: 'Agressivo' })
    );

    await vi.waitFor(() =>
      expect(trackEvent).toHaveBeenCalledWith('live_aggressiveness_changed', {
        from: 'auto',
        to: 'aggressive',
        mode: 'manual',
        level: 'aggressive',
        quarter: 3,
        score_diff: 7,
      })
    );
    const changed = trackEvent.mock.calls.filter(
      ([name]) => name === 'live_aggressiveness_changed'
    );
    expect(changed).toHaveLength(1);
  });

  describe('the pause menu opened event', () => {
    const opened = () =>
      trackEvent.mock.calls.filter(([name]) => name === 'live_pause_menu_opened');

    it('is sent once with the esc trigger', () => {
      uiSlice = { ...uiSlice, isPaused: true };
      const { rerender } = render(<LiveGameBroadcast {...props} />);

      fireEvent.keyDown(window, { key: 'Escape' });
      rerender(<LiveGameBroadcast {...props} />);

      expect(opened()).toEqual([['live_pause_menu_opened', { trigger: 'esc' }]]);
    });

    it('is sent once with the button trigger', () => {
      const { rerender } = render(<LiveGameBroadcast {...props} />);

      fireEvent.click(screen.getByTestId('open-menu-button'));
      uiSlice = { ...uiSlice, isPaused: true };
      rerender(<LiveGameBroadcast {...props} />);

      expect(opened()).toEqual([['live_pause_menu_opened', { trigger: 'button' }]]);
    });

    it('is sent with the fourth_down trigger when the menu opens by itself', () => {
      uiSlice = {
        ...uiSlice,
        isPaused: true,
        isAwaitingDecision: true,
        tacticalPrompt: {
          type: 'fourth_down',
          message: '4th Down Decision',
          options: [{ id: 'punt', label: 'Punt' }],
        },
      };
      render(<LiveGameBroadcast {...props} />);

      expect(opened()).toEqual([['live_pause_menu_opened', { trigger: 'fourth_down' }]]);
    });

    it('is not sent while the menu stays closed', () => {
      render(<LiveGameBroadcast {...props} />);

      expect(opened()).toEqual([]);
    });
  });

  it('opens the menu from the MENU button, pausing the game, and resumes on close', () => {
    const { rerender } = render(<LiveGameBroadcast {...props} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('open-menu-button'));
    expect(actions.pauseGame).toHaveBeenCalledOnce();

    uiSlice = { ...uiSlice, isPaused: true };
    rerender(<LiveGameBroadcast {...props} />);
    expect(screen.getByRole('dialog', { name: 'Pausa' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao jogo' }));
    expect(actions.resumeGame).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the same menu from ESC as from the button', () => {
    uiSlice = { ...uiSlice, isPaused: true };
    render(<LiveGameBroadcast {...props} />);

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(screen.getByRole('dialog', { name: 'Pausa' })).toBeInTheDocument();
  });

  it('draws the menu inside the broadcast theme, in a narrow container, in both themes', () => {
    uiSlice = { ...uiSlice, isPaused: true };
    for (const theme of ['light', 'dark']) {
      document.documentElement.className = theme;
      const { unmount } = render(
        <div style={{ width: 360 }}>
          <LiveGameBroadcast {...props} />
        </div>
      );
      fireEvent.keyDown(window, { key: 'Escape' });

      const dialog = screen.getByRole('dialog', { name: 'Pausa' });
      expect(dialog.closest('.live-broadcast')).not.toBeNull();
      expect(dialog).toHaveClass('w-full');
      expect(screen.getAllByRole('tab')[0]).toHaveClass('min-w-0');
      unmount();
    }
    document.documentElement.className = '';
  });

  it('has no MENU button on a watched game', () => {
    render(<LiveGameBroadcast {...props} spectator={{ onLeave: vi.fn(), leaveLabel: 'Leave' }} />);

    expect(screen.queryByTestId('open-menu-button')).not.toBeInTheDocument();
  });

  it('pauses the game without opening the pause window', () => {
    render(<LiveGameBroadcast {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'PAUSE' }));

    expect(actions.pauseGame).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('has no field or mute toggle any more', () => {
    render(<LiveGameBroadcast {...props} />);

    expect(screen.queryByTitle('Hide field')).not.toBeInTheDocument();
    expect(screen.queryByText('REDZONE BOSS LIVE')).not.toBeInTheDocument();
  });
});
