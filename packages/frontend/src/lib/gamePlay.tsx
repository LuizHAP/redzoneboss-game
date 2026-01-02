/**
 * Game Play Context and Provider for Real-Time Game Simulation
 *
 * This module provides game simulation state management using React Context,
 * with play-by-play updates, score tracking, and tactical decision prompts.
 */

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import type {
  SimulationGameState,
  SimulationEvent,
  PlayerGameStats,
  TeamSimulationStats,
  PlayOutcome,
  OffensivePlayCall,
  DefensivePlayCall,
  GamePhase,
} from '@endzone/shared/types/simulation';

/**
 * Simulation speed settings
 */
export type SimulationSpeed = 'instant' | 'fast' | 'normal' | 'detailed';

/**
 * Team info for display
 */
export interface TeamInfo {
  id: string;
  name: string;
  city: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  logoUrl?: string;
}

/**
 * Tactical decision prompt
 */
export interface TacticalPrompt {
  type: 'play_call' | 'timeout' | 'challenge' | 'two_point_decision' | 'fourth_down';
  message: string;
  options: Array<{
    id: string;
    label: string;
    description?: string;
    playCall?: OffensivePlayCall | DefensivePlayCall;
  }>;
}

/**
 * Game play state interface
 */
export interface GamePlayState {
  /** Unique game identifier */
  gameId: string | null;
  /** Current game state from simulation */
  gameState: SimulationGameState | null;
  /** Home team info */
  homeTeam: TeamInfo | null;
  /** Away team info */
  awayTeam: TeamInfo | null;
  /** All play events in order */
  plays: SimulationEvent[];
  /** Home team statistics */
  homeTeamStats: TeamSimulationStats | null;
  /** Away team statistics */
  awayTeamStats: TeamSimulationStats | null;
  /** Player statistics */
  playerStats: PlayerGameStats[];
  /** Whether the game is currently playing */
  isPlaying: boolean;
  /** Whether the game is paused */
  isPaused: boolean;
  /** Whether waiting for tactical decision */
  isAwaitingDecision: boolean;
  /** Current tactical prompt if awaiting decision */
  tacticalPrompt: TacticalPrompt | null;
  /** Simulation speed setting */
  speed: SimulationSpeed;
  /** Whether game is loading */
  isLoading: boolean;
  /** Current error if any */
  error: string | null;
  /** Last play outcome */
  lastPlayOutcome: PlayOutcome | null;
}

/**
 * Game play context value interface
 */
export interface GamePlayContextValue extends GamePlayState {
  /** Initialize a new game */
  initializeGame: (gameId: string, homeTeam: TeamInfo, awayTeam: TeamInfo) => Promise<void>;
  /** Start the game simulation */
  startGame: () => void;
  /** Pause the game */
  pauseGame: () => void;
  /** Resume the game */
  resumeGame: () => void;
  /** Play next play (for manual advancement) */
  playNextPlay: () => void;
  /** Set simulation speed */
  setSimulationSpeed: (speed: SimulationSpeed) => void;
  /** Submit tactical decision */
  submitDecision: (optionId: string) => void;
  /** Reset game state */
  resetGame: () => void;
  /** Simulate entire game instantly */
  simulateInstantly: () => Promise<void>;
}

/**
 * Initial game state
 */
const initialState: GamePlayState = {
  gameId: null,
  gameState: null,
  homeTeam: null,
  awayTeam: null,
  plays: [],
  homeTeamStats: null,
  awayTeamStats: null,
  playerStats: [],
  isPlaying: false,
  isPaused: false,
  isAwaitingDecision: false,
  tacticalPrompt: null,
  speed: 'normal',
  isLoading: false,
  error: null,
  lastPlayOutcome: null,
};

/**
 * Default game play context
 */
const defaultGamePlayContext: GamePlayContextValue = {
  ...initialState,
  initializeGame: async () => {},
  startGame: () => {},
  pauseGame: () => {},
  resumeGame: () => {},
  playNextPlay: () => {},
  setSimulationSpeed: () => {},
  submitDecision: () => {},
  resetGame: () => {},
  simulateInstantly: async () => {},
};

/**
 * Game Play React Context
 */
const GamePlayContext = createContext<GamePlayContextValue>(defaultGamePlayContext);

/**
 * Props for the GamePlayProvider component
 */
interface GamePlayProviderProps {
  children: ReactNode;
}

/**
 * Generate a mock play event for simulation
 */
function generateMockPlay(
  gameState: SimulationGameState,
  _playNumber: number,
  homeTeamId: string,
  awayTeamId: string
): { event: SimulationEvent; outcome: PlayOutcome; newState: SimulationGameState } {
  const isPossessionHome = gameState.possession?.isHome ?? true;
  const offenseTeamId = isPossessionHome ? homeTeamId : awayTeamId;
  const defenseTeamId = isPossessionHome ? awayTeamId : homeTeamId;

  const playTypes = ['run', 'pass', 'pass', 'pass'] as const;
  const playType = playTypes[Math.floor(Math.random() * playTypes.length)];

  const yardsGained = Math.floor(Math.random() * 15) - 3;
  const isComplete = playType === 'pass' ? Math.random() > 0.35 : true;
  const actualYards = isComplete ? yardsGained : 0;

  const currentDown = gameState.downAndDistance?.down ?? 1;
  const distance = gameState.downAndDistance?.distance ?? 10;
  const currentLOS = gameState.downAndDistance?.lineOfScrimmage ?? 25;

  const newLOS = Math.min(100, Math.max(0, currentLOS + actualYards));
  const isFirstDown = actualYards >= distance;
  const isTouchdown = newLOS >= 100;

  // Update clock
  const timeElapsed = Math.floor(Math.random() * 30) + 15;
  const newTimeRemaining = Math.max(0, gameState.clock.timeRemaining - timeElapsed);

  // Determine next down
  let newDown: 1 | 2 | 3 | 4 = currentDown;
  let newDistance = distance - actualYards;

  if (isFirstDown || isTouchdown) {
    newDown = 1;
    newDistance = 10;
  } else if (currentDown < 4) {
    newDown = (currentDown + 1) as 1 | 2 | 3 | 4;
  }

  // Score updates
  let newHomeScore = gameState.score.home;
  let newAwayScore = gameState.score.away;

  if (isTouchdown) {
    if (isPossessionHome) {
      newHomeScore += 7; // TD + XP
    } else {
      newAwayScore += 7;
    }
  }

  const descriptions = {
    run: [
      `${actualYards > 0 ? 'runs' : 'stuffed at the line'} for ${actualYards} yards`,
      `rushes up the middle for ${actualYards} yards`,
      `sweep to the ${Math.random() > 0.5 ? 'left' : 'right'} for ${actualYards} yards`,
    ],
    pass: isComplete
      ? [
          `complete for ${actualYards} yards`,
          `finds the receiver for a ${actualYards} yard gain`,
          `throws to the ${Math.random() > 0.5 ? 'flats' : 'slot'} for ${actualYards} yards`,
        ]
      : ['pass incomplete', 'overthrown, incomplete', 'dropped by the receiver'],
  };

  const descArray = descriptions[playType];
  const description = descArray[Math.floor(Math.random() * descArray.length)];

  const event: SimulationEvent = {
    timestamp: Date.now(),
    gameId: gameState.gameId,
    quarter: gameState.clock.quarter,
    time: formatTime(gameState.clock.timeRemaining),
    eventType: 'play',
    description: `${currentDown}${getOrdinalSuffix(currentDown)} & ${distance} at ${offenseTeamId} ${currentLOS}: ${description}${isFirstDown ? ' - FIRST DOWN!' : ''}${isTouchdown ? ' - TOUCHDOWN!' : ''}`,
    details: {
      playType,
      yardsGained: actualYards,
      down: currentDown,
      distance,
      offenseTeamId,
      defenseTeamId,
    },
  };

  const outcome: PlayOutcome = {
    playType,
    result: isTouchdown ? 'touchdown' : isFirstDown ? 'first_down' : isComplete ? 'complete' : 'incomplete',
    yardsGained: actualYards,
    isFirstDown,
    isTurnover: false,
    isScoring: isTouchdown,
    scoringType: isTouchdown ? 'touchdown' : undefined,
    scoringTeamId: isTouchdown ? offenseTeamId : undefined,
    pointsScored: isTouchdown ? 7 : 0,
    description: event.description,
    timeElapsed,
  };

  // Determine if possession changes (turnover on downs, score, etc.)
  let newPossession = gameState.possession;
  if (isTouchdown || (currentDown === 4 && !isFirstDown)) {
    // Change possession after TD or turnover on downs
    newPossession = gameState.possession
      ? {
          ...gameState.possession,
          teamId: isPossessionHome ? awayTeamId : homeTeamId,
          isHome: !isPossessionHome,
          driveNumber: gameState.possession.driveNumber + 1,
          drivePlays: 0,
          driveYards: 0,
          driveStartYardLine: 25,
        }
      : null;
  } else if (newPossession) {
    newPossession = {
      ...newPossession,
      drivePlays: newPossession.drivePlays + 1,
      driveYards: newPossession.driveYards + actualYards,
    };
  }

  const newState: SimulationGameState = {
    ...gameState,
    clock: {
      ...gameState.clock,
      timeRemaining: newTimeRemaining,
    },
    score: {
      ...gameState.score,
      home: newHomeScore,
      away: newAwayScore,
    },
    possession: newPossession,
    downAndDistance: {
      down: newDown,
      distance: newDistance,
      lineOfScrimmage: isTouchdown ? 25 : newLOS,
      firstDownMarker: isTouchdown ? 35 : newLOS + newDistance,
    },
    phase: newTimeRemaining <= 0 && gameState.clock.quarter >= 4 ? 'game_over' : 'normal_play',
  };

  return { event, outcome, newState };
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getOrdinalSuffix(n: number): string {
  const suffixes = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return suffixes[(v - 20) % 10] || suffixes[v] || suffixes[0];
}

/**
 * Game Play Provider Component
 *
 * Manages real-time game simulation state, play-by-play updates,
 * and tactical decision prompts.
 */
export function GamePlayProvider({ children }: GamePlayProviderProps) {
  const [state, setState] = useState<GamePlayState>(initialState);
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const playCountRef = useRef(0);

  /**
   * Get delay based on simulation speed
   */
  const getPlayDelay = useCallback((speed: SimulationSpeed): number => {
    switch (speed) {
      case 'instant':
        return 0;
      case 'fast':
        return 500;
      case 'normal':
        return 2000;
      case 'detailed':
        return 4000;
      default:
        return 2000;
    }
  }, []);

  /**
   * Initialize a new game
   */
  const initializeGame = useCallback(
    async (gameId: string, homeTeam: TeamInfo, awayTeam: TeamInfo): Promise<void> => {
      console.log('[GamePlay] Initializing game:', { gameId, homeTeam: homeTeam.name, awayTeam: awayTeam.name });
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        // Create initial game state
        const initialGameState: SimulationGameState = {
          gameId,
          homeTeamId: homeTeam.id,
          awayTeamId: awayTeam.id,
          phase: 'pre_game',
          clock: {
            quarter: 1,
            timeRemaining: 900, // 15 minutes
            playClockRemaining: 40,
            isRunning: false,
          },
          score: {
            home: 0,
            away: 0,
            homeByQuarter: [0, 0, 0, 0, 0],
            awayByQuarter: [0, 0, 0, 0, 0],
          },
          possession: {
            teamId: homeTeam.id,
            isHome: true,
            driveNumber: 1,
            drivePlays: 0,
            driveYards: 0,
            driveStartTime: 900,
            driveStartYardLine: 25,
          },
          downAndDistance: {
            down: 1,
            distance: 10,
            lineOfScrimmage: 25,
            firstDownMarker: 35,
          },
          isKickoff: true,
          receivingTeamId: awayTeam.id,
          homeTimeouts: 3,
          awayTimeouts: 3,
          homeChallenges: 2,
          awayChallenges: 2,
        };

        const initialHomeStats: TeamSimulationStats = {
          teamId: homeTeam.id,
          gameId,
          totalPlays: 0,
          totalYards: 0,
          passingYards: 0,
          rushingYards: 0,
          passingAttempts: 0,
          passingCompletions: 0,
          rushingAttempts: 0,
          firstDowns: 0,
          thirdDownAttempts: 0,
          thirdDownConversions: 0,
          fourthDownAttempts: 0,
          fourthDownConversions: 0,
          redZoneAttempts: 0,
          redZoneTouchdowns: 0,
          redZoneFieldGoals: 0,
          turnovers: 0,
          penalties: 0,
          penaltyYards: 0,
          timeOfPossessionSeconds: 0,
          sacksAllowed: 0,
          sacksRecorded: 0,
        };

        const initialAwayStats: TeamSimulationStats = {
          ...initialHomeStats,
          teamId: awayTeam.id,
        };

        setState({
          ...initialState,
          gameId,
          gameState: initialGameState,
          homeTeam,
          awayTeam,
          homeTeamStats: initialHomeStats,
          awayTeamStats: initialAwayStats,
          isLoading: false,
        });

        playCountRef.current = 0;
        console.log('[GamePlay] Game initialized successfully', {
          gameId,
          phase: initialGameState.phase,
          isLoading: false
        });
      } catch (error) {
        console.error('[GamePlay] Error initializing game:', error);
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : 'Failed to initialize game',
        }));
      }
    },
    []
  );

  /**
   * Execute a single play
   */
  const executePlay = useCallback(() => {
    setState((prev) => {
      if (!prev.gameState || !prev.homeTeam || !prev.awayTeam) return prev;
      if (prev.gameState.phase === 'game_over') {
        // Stop the interval when game is over
        if (playIntervalRef.current) {
          clearInterval(playIntervalRef.current);
          playIntervalRef.current = null;
        }
        return { ...prev, isPlaying: false };
      }

      const { event, outcome, newState } = generateMockPlay(
        prev.gameState,
        playCountRef.current,
        prev.homeTeam.id,
        prev.awayTeam.id
      );

      playCountRef.current += 1;

      // Update team stats
      const isPossessionHome = prev.gameState.possession?.isHome ?? true;
      let newHomeStats = prev.homeTeamStats;
      let newAwayStats = prev.awayTeamStats;

      if (newHomeStats && newAwayStats) {
        const offenseStats = isPossessionHome ? newHomeStats : newAwayStats;
        const isPass = outcome.playType === 'pass';

        const updatedOffenseStats = {
          ...offenseStats,
          totalPlays: offenseStats.totalPlays + 1,
          totalYards: offenseStats.totalYards + outcome.yardsGained,
          passingYards: isPass ? offenseStats.passingYards + outcome.yardsGained : offenseStats.passingYards,
          rushingYards: !isPass ? offenseStats.rushingYards + outcome.yardsGained : offenseStats.rushingYards,
          passingAttempts: isPass ? offenseStats.passingAttempts + 1 : offenseStats.passingAttempts,
          passingCompletions: isPass && outcome.result === 'complete' ? offenseStats.passingCompletions + 1 : offenseStats.passingCompletions,
          rushingAttempts: !isPass ? offenseStats.rushingAttempts + 1 : offenseStats.rushingAttempts,
          firstDowns: outcome.isFirstDown ? offenseStats.firstDowns + 1 : offenseStats.firstDowns,
        };

        if (isPossessionHome) {
          newHomeStats = updatedOffenseStats;
        } else {
          newAwayStats = updatedOffenseStats;
        }
      }

      // Check for quarter change
      if (newState.clock.timeRemaining <= 0 && newState.clock.quarter < 4) {
        newState.clock.quarter = (newState.clock.quarter + 1) as 1 | 2 | 3 | 4;
        newState.clock.timeRemaining = 900;
      }

      // Random chance for tactical prompt (10% chance)
      const shouldShowPrompt = Math.random() < 0.1 && prev.gameState.downAndDistance?.down === 4;
      const tacticalPrompt: TacticalPrompt | null = shouldShowPrompt
        ? {
            type: 'fourth_down',
            message: '4th Down Decision',
            options: [
              { id: 'go_for_it', label: 'Go for it', description: 'Try to convert the 4th down' },
              { id: 'punt', label: 'Punt', description: 'Punt the ball to the other team' },
              { id: 'field_goal', label: 'Field Goal', description: 'Attempt a field goal' },
            ],
          }
        : null;

      return {
        ...prev,
        gameState: newState,
        plays: [...prev.plays, event],
        lastPlayOutcome: outcome,
        homeTeamStats: newHomeStats,
        awayTeamStats: newAwayStats,
        isAwaitingDecision: shouldShowPrompt,
        tacticalPrompt,
        isPaused: shouldShowPrompt ? true : prev.isPaused,
      };
    });
  }, []);

  /**
   * Start the game simulation
   */
  const startGame = useCallback(() => {
    console.log('[GamePlay] startGame called');
    setState((prev) => {
      if (!prev.gameState) {
        console.error('[GamePlay] Cannot start game - gameState is null');
        return prev;
      }

      console.log('[GamePlay] Starting game simulation', {
        phase: prev.gameState.phase,
        speed: prev.speed,
        isLoading: prev.isLoading
      });

      const delay = getPlayDelay(prev.speed);

      if (delay > 0) {
        playIntervalRef.current = setInterval(executePlay, delay);
      }

      return {
        ...prev,
        isPlaying: true,
        isPaused: false,
        gameState: {
          ...prev.gameState,
          phase: 'normal_play' as GamePhase,
          clock: {
            ...prev.gameState.clock,
            isRunning: true,
          },
        },
      };
    });
  }, [getPlayDelay, executePlay]);

  /**
   * Pause the game
   */
  const pauseGame = useCallback(() => {
    if (playIntervalRef.current) {
      clearInterval(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    setState((prev) => ({ ...prev, isPaused: true }));
  }, []);

  /**
   * Resume the game
   */
  const resumeGame = useCallback(() => {
    setState((prev) => {
      const delay = getPlayDelay(prev.speed);

      if (delay > 0 && !playIntervalRef.current) {
        playIntervalRef.current = setInterval(executePlay, delay);
      }

      return { ...prev, isPaused: false, isAwaitingDecision: false, tacticalPrompt: null };
    });
  }, [getPlayDelay, executePlay]);

  /**
   * Play next play manually
   */
  const playNextPlay = useCallback(() => {
    executePlay();
  }, [executePlay]);

  /**
   * Set simulation speed
   */
  const setSimulationSpeed = useCallback(
    (speed: SimulationSpeed) => {
      setState((prev) => {
        // Update interval if playing
        if (prev.isPlaying && !prev.isPaused && playIntervalRef.current) {
          clearInterval(playIntervalRef.current);
          const delay = getPlayDelay(speed);
          if (delay > 0) {
            playIntervalRef.current = setInterval(executePlay, delay);
          }
        }
        return { ...prev, speed };
      });
    },
    [getPlayDelay, executePlay]
  );

  /**
   * Submit tactical decision
   */
  const submitDecision = useCallback(
    (_optionId: string) => {
      setState((prev) => ({
        ...prev,
        isAwaitingDecision: false,
        tacticalPrompt: null,
      }));

      // Resume game after decision
      resumeGame();
    },
    [resumeGame]
  );

  /**
   * Reset game state
   */
  const resetGame = useCallback(() => {
    if (playIntervalRef.current) {
      clearInterval(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    playCountRef.current = 0;
    setState(initialState);
  }, []);

  /**
   * Simulate entire game instantly
   */
  const simulateInstantly = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));

    // Simulate all plays at once
    for (let i = 0; i < 120; i++) {
      executePlay();
    }

    setState((prev) => ({
      ...prev,
      isLoading: false,
      isPlaying: false,
      gameState: prev.gameState
        ? {
            ...prev.gameState,
            phase: 'game_over' as GamePhase,
          }
        : null,
    }));
  }, [executePlay]);

  const value: GamePlayContextValue = {
    ...state,
    initializeGame,
    startGame,
    pauseGame,
    resumeGame,
    playNextPlay,
    setSimulationSpeed,
    submitDecision,
    resetGame,
    simulateInstantly,
  };

  return <GamePlayContext.Provider value={value}>{children}</GamePlayContext.Provider>;
}

/**
 * Hook to access game play context
 *
 * @throws Error if used outside of GamePlayProvider
 */
export function useGamePlay(): GamePlayContextValue {
  const context = useContext(GamePlayContext);
  if (context === undefined) {
    throw new Error('useGamePlay must be used within a GamePlayProvider');
  }
  return context;
}

export default GamePlayProvider;
