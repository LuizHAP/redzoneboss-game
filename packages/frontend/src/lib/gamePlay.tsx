/**
 * Game Play Context and Provider for Real-Time Game Simulation
 *
 * This module provides game simulation state management using React Context,
 * with play-by-play updates, score tracking, and tactical decision prompts.
 */

import type { CoinTossResult, KickoffResult, CeremonyPhase } from '@endzone/shared/types/ceremony';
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
import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';

import { makeAiTacticalDecision } from './makeAiTacticalDecision';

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
  standings?: {
    wins: number;
    losses: number;
    ties: number;
  };
}

/**
 * Background game simulation (other games in the week)
 */
export interface BackgroundGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamName: string;
  homeTeamAbbr: string;
  awayTeamName: string;
  awayTeamAbbr: string;
  homeScore: number;
  awayScore: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  quarter?: number;
  timeRemaining?: number;
  lastScoringTeam?: 'home' | 'away';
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
  /** User's team ID (which team the user controls) */
  userTeamId: string | null;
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
  /** Current ceremony phase */
  ceremonyPhase: CeremonyPhase;
  /** Coin toss result */
  coinTossResult: CoinTossResult | null;
  /** Kickoff result */
  kickoffResult: KickoffResult | null;
  /** Whether simulating instantly (auto-decide all prompts) */
  isSimulatingInstantly: boolean;
  /** Other games in the week (background simulation) */
  backgroundGames: BackgroundGame[];
  /** Current week number */
  currentWeek: number;
  /** Whether AI decision maker is active (auto-decides tactical prompts) */
  aiDecisionMaker: boolean;
  /** Pending tactical decision from user (to be executed by executePlayAsync) */
  pendingTacticalDecision?: 'punt' | 'field_goal' | 'go_for_it';
}

/**
 * Game play context value interface
 */
export interface GamePlayContextValue extends GamePlayState {
  /** Initialize a new game */
  initializeGame: (
    gameId: string,
    homeTeam: TeamInfo,
    awayTeam: TeamInfo,
    userTeamId: string | null
  ) => Promise<void>;
  /** Handle coin toss choices from user */
  handleCoinTossChoices: (choices: {
    userCall: 'heads' | 'tails' | null;
    actualResult: 'heads' | 'tails' | null;
    userWonToss: boolean;
    decision: 'receive' | 'defer';
  }) => void;
  /** Start the game simulation (triggers coin toss) */
  startGame: () => void;
  /** Proceed from coin toss to kickoff */
  proceedToKickoff: () => void;
  /** Proceed from kickoff result to game play */
  proceedToGamePlay: () => void;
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
  /** Toggle AI decision maker on/off */
  toggleAiDecisionMaker: () => void;
}

/**
 * Initial game state
 */
const initialState: GamePlayState = {
  gameId: null,
  gameState: null,
  homeTeam: null,
  awayTeam: null,
  userTeamId: null,
  plays: [],
  homeTeamStats: null,
  awayTeamStats: null,
  playerStats: [],
  isPlaying: false,
  isPaused: false,
  isAwaitingDecision: false,
  tacticalPrompt: null,
  speed: 'fast',
  isLoading: false,
  error: null,
  lastPlayOutcome: null,
  ceremonyPhase: 'none',
  coinTossResult: null,
  kickoffResult: null,
  isSimulatingInstantly: false,
  backgroundGames: [],
  currentWeek: 1,
  aiDecisionMaker: false,
};

/**
 * Default game play context
 */
const defaultGamePlayContext: GamePlayContextValue = {
  ...initialState,
  initializeGame: async () => {},
  startGame: () => {},
  proceedToKickoff: () => {},
  proceedToGamePlay: () => {},
  pauseGame: () => {},
  resumeGame: () => {},
  playNextPlay: () => {},
  setSimulationSpeed: () => {},
  submitDecision: () => {},
  resetGame: () => {},
  simulateInstantly: async () => {},
  handleCoinTossChoices: () => {},
  toggleAiDecisionMaker: () => {},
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
 * Execute a play via the backend API using NFL-realistic simulation engine
 * This is the new implementation for Flow #2: Live Game Play
 *
 * @param gameId - The game ID
 * @param playType - The type of play to execute
 * @param tacticalDecision - Optional tactical decision for 4th down
 * @param homeTeam - Home team information for description generation
 * @param awayTeam - Away team information for description generation
 * @param possession - Current possession info (which team has the ball)
 * @returns The play result and updated game state from backend
 */
export async function executeBackendPlay(
  gameId: string,
  playType: 'run' | 'pass' | 'punt' | 'field_goal',
  tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined,
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  possession: { teamId: string; isHome: boolean }
): Promise<{
  event: SimulationEvent;
  outcome: PlayOutcome;
  newState: SimulationGameState;
} | null> {
  try {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

    const response = await fetch(`${apiUrl}/simulation/game/${gameId}/play`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playType, tacticalDecision }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      if (errorData.isGameOver) {
        console.log('[GamePlay] Backend reported game is over');
        return null;
      }
      throw new Error(errorData.error || 'Play execution failed');
    }

    const data = await response.json();

    if (!data.success || !data.data) {
      throw new Error('Invalid response from backend');
    }

    const { play, gameState, nextDown } = data.data;

    // Get team information from backend response (fallback to frontend data if not available)
    const offensiveTeam = possession.isHome ? homeTeam : awayTeam;
    const teamAbbr = play.teamAbbreviation || offensiveTeam.abbreviation;
    const playerName = play.playerName;

    // Generate description with player name and team info
    const generateDescription = (playData: typeof play): string => {
      const { playType, result, yardsGained, distance, points } = playData;

      // Scoring plays
      if (points > 0) {
        if (playType === 'field_goal') {
          // FIX: Backend returns 'field_goal' for successful field goals, not 'field_goal_good'
          return `${result === 'field_goal' ? 'Field goal is GOOD!' : 'Field goal is NO GOOD!'}`;
        }
        // Touchdown with player name
        if (playerName) {
          return `${playerName} (${teamAbbr}) scores a TOUCHDOWN!`;
        }
        return `${teamAbbr} scores a TOUCHDOWN!`;
      }

      // Punt
      if (playType === 'punt') {
        return `${teamAbbr} punts ${yardsGained} yards`;
      }

      // Field goal miss
      if (playType === 'field_goal') {
        return `Field goal is NO GOOD`;
      }

      // Regular plays - use player name if available
      if (playType === 'run') {
        const runVariations =
          yardsGained <= 0
            ? [`stuffed for no gain`, `tackled in the backfield`, `stopped for a loss`]
            : yardsGained <= 3
              ? [
                  `runs for ${yardsGained} yards`,
                  `short gain of ${yardsGained} yards`,
                  `pushes forward for ${yardsGained} yards`,
                ]
              : yardsGained <= 10
                ? [
                    `runs for ${yardsGained} yards`,
                    `rushes for ${yardsGained} yards`,
                    `finds a hole for ${yardsGained} yards`,
                  ]
                : [
                    `breaks loose for ${yardsGained} yards!`,
                    `big run of ${yardsGained} yards!`,
                    `explodes through for ${yardsGained} yards!`,
                  ];

        const baseDesc = runVariations[Math.floor(Math.random() * runVariations.length)];
        if (playerName) {
          return `${playerName} (${teamAbbr}) ${baseDesc}${yardsGained >= distance && yardsGained > 0 ? ' - FIRST DOWN!' : ''}`;
        }
        return `${teamAbbr} ${baseDesc}${yardsGained >= distance && yardsGained > 0 ? ' - FIRST DOWN!' : ''}`;
      } else if (playType === 'pass') {
        if (result === 'incomplete') {
          const incompleteVariations = [
            'pass incomplete',
            'pass falls incomplete',
            'overthrown, incomplete',
          ];
          if (playerName) {
            return `${playerName} (${teamAbbr}) ${incompleteVariations[Math.floor(Math.random() * incompleteVariations.length)]}`;
          }
          return `${teamAbbr} ${incompleteVariations[Math.floor(Math.random() * incompleteVariations.length)]}`;
        } else if (yardsGained <= 0) {
          if (playerName) {
            return `${playerName} (${teamAbbr}) sacked for ${Math.abs(yardsGained)}`;
          }
          return `${teamAbbr} sacked for ${Math.abs(yardsGained)}`;
        } else {
          const passVariations =
            yardsGained <= 10
              ? [
                  `complete for ${yardsGained} yards`,
                  `short pass for ${yardsGained} yards`,
                  `finds receiver for ${yardsGained} yards`,
                ]
              : yardsGained <= 20
                ? [
                    `complete for ${yardsGained} yards`,
                    `connects for ${yardsGained} yards`,
                    `pass complete for ${yardsGained} yards`,
                  ]
                : [
                    `deep pass complete for ${yardsGained} yards!`,
                    `bombs it for ${yardsGained} yards!`,
                    `huge gain of ${yardsGained} yards!`,
                  ];

          const baseDesc = passVariations[Math.floor(Math.random() * passVariations.length)];
          if (playerName) {
            return `${playerName} (${teamAbbr}) ${baseDesc}${yardsGained >= distance ? ' - FIRST DOWN!' : ''}`;
          }
          return `${teamAbbr} ${baseDesc}${yardsGained >= distance ? ' - FIRST DOWN!' : ''}`;
        }
      }

      return `${teamAbbr} ${playType}: ${yardsGained} yards`;
    };

    // Use backend description if available, otherwise generate one
    const betterDescription = play.description || generateDescription(play);

    // Map backend response to frontend SimulationEvent format
    // Add team abbreviation to time display (e.g., "Q1 14:37 TB")
    const timeWithTeam = `${play.quarter > 4 ? 'OT' : 'Q' + play.quarter} ${play.time} ${teamAbbr}`;

    const event: SimulationEvent = {
      timestamp: Date.now(),
      gameId,
      quarter: play.quarter,
      time: timeWithTeam, // Use time with team abbreviation
      eventType: play.points > 0 ? 'scoring' : 'play',
      description: betterDescription,
      details: {
        playType: play.playType,
        result: play.result,
        yardsGained: play.yardsGained,
        points: play.points,
        isScoring: play.points > 0,
        down: play.down,
        distance: play.distance,
        yardLine: play.yardLine,
        fieldPosition: nextDown.fieldPosition, // ✅ Usa nextDown.fieldPosition
        offenseTeamId: possession.teamId,
      },
    };

    // Map backend response to frontend PlayOutcome format
    const outcome: PlayOutcome = {
      playType: play.playType,
      result: play.result,
      yardsGained: play.yardsGained,
      isFirstDown: play.yardsGained >= play.distance,
      isTurnover: ['turnover', 'interception', 'fumble'].includes(play.result),
      isScoring: play.points > 0,
      pointsScored: play.points,
      description: betterDescription,
      timeElapsed: 0, // Backend handles time
      offenseTeamId: possession.teamId,
      offenseTeamAbbreviation: offensiveTeam.abbreviation, // Use frontend team abbreviation to match colors
      offenseTeamPrimaryColor: offensiveTeam.primaryColor,
      offenseTeamSecondaryColor: offensiveTeam.secondaryColor,
    };

    // Add outcome to details for filtering
    event.details.outcome = outcome;

    // Map backend response to frontend SimulationGameState format
    const [timeMinutes, timeSeconds] = gameState.timeRemaining.split(':');
    const timeRemaining = parseInt(timeMinutes) * 60 + parseInt(timeSeconds);

    const newState: SimulationGameState = {
      gameId,
      homeTeamId: '',
      awayTeamId: '',
      receivingTeamId: '',
      phase: gameState.isCompleted ? 'game_over' : 'normal_play',
      score: {
        home: gameState.homeScore,
        away: gameState.awayScore,
        homeByQuarter: [0, 0, 0, 0, 0], // Backend doesn't track this
        awayByQuarter: [0, 0, 0, 0, 0],
      },
      possession: {
        teamId: gameState.possession === 'home' ? 'home' : 'away',
        isHome: gameState.possession === 'home',
        driveNumber: 1,
        drivePlays: 0,
        driveYards: 0,
        driveStartTime: timeRemaining,
        driveStartYardLine: nextDown.yardLine,
      },
      downAndDistance: {
        down: nextDown.down as 1 | 2 | 3 | 4,
        distance: nextDown.distance,
        lineOfScrimmage: nextDown.yardLine,
        firstDownMarker: Math.min(100, nextDown.yardLine + 10),
      },
      clock: {
        quarter: gameState.quarter as 1 | 2 | 3 | 4,
        timeRemaining,
        playClockRemaining: 40,
        isRunning: !gameState.isCompleted,
      },
      homeTimeouts: 3,
      awayTimeouts: 3,
      homeChallenges: 2,
      awayChallenges: 2,
      isKickoff: false,
    };

    console.log('[GamePlay] ✅ Play executed via backend:', play.description);

    return { event, outcome, newState };
  } catch (error) {
    console.error('[GamePlay] Failed to execute play via backend:', error);
    return null;
  }
}

/**
 * Generate a mock play event for simulation
 */
function generateMockPlay(
  gameState: SimulationGameState,
  _playNumber: number,
  homeTeamId: string,
  awayTeamId: string,
  homeTeam: TeamInfo,
  awayTeam: TeamInfo
): { event: SimulationEvent; outcome: PlayOutcome; newState: SimulationGameState } {
  const isPossessionHome = gameState.possession?.isHome ?? true;
  const offenseTeamId = isPossessionHome ? homeTeamId : awayTeamId;
  const defenseTeamId = isPossessionHome ? awayTeamId : homeTeamId;

  // Handle kickoff
  if (gameState.isKickoff) {
    const receivingTeamId = isPossessionHome ? homeTeamId : awayTeamId;
    const kickingTeam = isPossessionHome ? awayTeam : homeTeam;
    const receivingTeam = isPossessionHome ? homeTeam : awayTeam;

    // Kickoff from 35-yard line (NFL standard)
    const kickDistance = 55 + Math.floor(Math.random() * 20); // 55-75 yards

    // Ball caught at: 100 - 35 (kickoff) - kickDistance = 65 - kickDistance
    const ballCaughtAt = 65 - kickDistance;

    // Touchback probability based on where ball lands
    let isTouchback = false;
    if (ballCaughtAt < -5) {
      isTouchback = Math.random() < 0.9; // 90% touchback on very deep kicks
    } else if (ballCaughtAt <= 0) {
      isTouchback = Math.random() < 0.65; // 65% touchback in end zone
    } else if (ballCaughtAt < 5) {
      isTouchback = Math.random() < 0.2; // 20% can still take touchback near goal line
    }

    // Return yards (15-40 yards on good returns)
    const returnYards = isTouchback ? 0 : 15 + Math.floor(Math.random() * 25);
    const catchPoint = Math.max(0, ballCaughtAt);
    const startingYardLine = isTouchback ? 25 : Math.min(50, catchPoint + returnYards);

    const event: SimulationEvent = {
      timestamp: Date.now(),
      gameId: gameState.gameId,
      quarter: gameState.clock.quarter,
      time: formatTime(gameState.clock.timeRemaining),
      eventType: 'play',
      description: isTouchback
        ? `${kickingTeam.abbreviation} kicks off ${kickDistance} yards into the end zone. Touchback. ${receivingTeam.abbreviation} will start at the 25 yard line.`
        : `${kickingTeam.abbreviation} kicks off ${kickDistance} yards. ${receivingTeam.abbreviation} returns for ${returnYards} yards to the ${startingYardLine}-yard line.`,
      details: {
        playType: 'kickoff',
        result: isTouchback ? 'touchback' : 'return',
        yardsGained: kickDistance,
        kickDistance,
        returnYards,
        startingYardLine,
        kickoffYardLine: 35, // NFL standard kickoff from 35-yard line
        isTouchback,
        yardLine: 35,
      },
    };

    // Build outcome object with team information for filtering
    const outcome: PlayOutcome = {
      playType: 'kickoff',
      result: isTouchback ? 'touchback' : 'return',
      yardsGained: kickDistance,
      isFirstDown: false,
      isTurnover: false,
      isScoring: false,
      description: isTouchback
        ? `Kickoff: ${kickDistance} yards, touchback`
        : `Kickoff: ${kickDistance} yards, return: ${returnYards} yards to the ${startingYardLine}`,
      timeElapsed: 10,
      offenseTeamId: receivingTeamId, // Receiving team has possession after kickoff
      offenseTeamAbbreviation: receivingTeam.abbreviation,
      offenseTeamPrimaryColor: receivingTeam.primaryColor,
      offenseTeamSecondaryColor: receivingTeam.secondaryColor,
    };

    // Add outcome to details for filtering
    event.details.outcome = outcome;

    const newState: SimulationGameState = {
      ...gameState,
      isKickoff: false,
      possession: {
        teamId: receivingTeamId,
        isHome: isPossessionHome, // Keep possession as it was set by coin toss
        driveNumber: 1,
        drivePlays: 0,
        driveYards: returnYards,
        driveStartTime: gameState.clock.timeRemaining,
        driveStartYardLine: startingYardLine,
      },
      downAndDistance: {
        down: 1,
        distance: 10,
        lineOfScrimmage: startingYardLine,
        firstDownMarker: startingYardLine + 10,
      },
      clock: {
        ...gameState.clock,
        timeRemaining: Math.max(0, gameState.clock.timeRemaining - 10), // 10 seconds for kickoff
        playClockRemaining: 40,
      },
    };

    return { event, outcome, newState };
  }

  const currentDown = gameState.downAndDistance?.down ?? 1;
  const distance = gameState.downAndDistance?.distance ?? 10;
  const currentLOS = gameState.downAndDistance?.lineOfScrimmage ?? 25;

  // More balanced play selection - slightly favor pass in NFL
  const playTypes = ['run', 'run', 'pass', 'pass', 'pass'] as const;
  const playType = playTypes[Math.floor(Math.random() * playTypes.length)] ?? 'run';

  // Better yards distribution - NFL average is ~5.5 yards per play
  // Generate yards: -2 to 20 yards, with bell curve favoring 4-8 yards
  let yardsGained: number;
  const rand = Math.random();

  if (playType === 'run') {
    // Running plays: -2 to 15 yards, avg ~4.5 yards
    if (rand < 0.1) {
      yardsGained = Math.floor(Math.random() * 3) - 2; // -2 to 0 (loss/no gain) - 10%
    } else if (rand < 0.6) {
      yardsGained = Math.floor(Math.random() * 6) + 2; // 2-7 yards (most common) - 50%
    } else if (rand < 0.9) {
      yardsGained = Math.floor(Math.random() * 5) + 8; // 8-12 yards (good gain) - 30%
    } else {
      yardsGained = Math.floor(Math.random() * 8) + 13; // 13-20 yards (big play) - 10%
    }
  } else {
    // Passing plays: -5 to 25 yards, avg ~6.5 yards
    if (rand < 0.15) {
      yardsGained = Math.floor(Math.random() * 6) - 5; // -5 to 0 (sack/loss) - 15%
    } else if (rand < 0.5) {
      yardsGained = Math.floor(Math.random() * 8) + 3; // 3-10 yards (most common) - 35%
    } else if (rand < 0.8) {
      yardsGained = Math.floor(Math.random() * 10) + 11; // 11-20 yards (good gain) - 30%
    } else {
      yardsGained = Math.floor(Math.random() * 15) + 21; // 21-35 yards (big play) - 20%
    }
  }

  // Pass completion rate: NFL average is ~65%
  const isComplete = playType === 'pass' ? Math.random() < 0.65 : true;
  const actualYards = isComplete ? yardsGained : 0;

  // Debug log for first 10 plays
  if (Math.random() < 0.01) {
    console.log('[GamePlay] Play debug:', {
      playType,
      yardsGained,
      isComplete,
      actualYards,
      currentLOS,
      distance,
    });
  }

  const newLOS = Math.min(100, Math.max(0, currentLOS + actualYards));
  const isFirstDown = actualYards >= distance;
  const isTouchdown = newLOS >= 100;

  // Update clock
  const timeElapsed = Math.floor(Math.random() * 30) + 15;
  const newTimeRemaining = Math.max(0, gameState.clock.timeRemaining - timeElapsed);

  // Determine next down
  let newDown: 1 | 2 | 3 | 4 = currentDown;
  let newDistance = Math.max(1, distance - actualYards); // Never less than 1 yard to go

  if (isFirstDown || isTouchdown) {
    newDown = 1;
    newDistance = 10;
  } else if (currentDown < 4) {
    newDown = (currentDown + 1) as 1 | 2 | 3 | 4;
  } else {
    // 4th down without conversion stays at 4th (will be handled by turnover logic)
    newDown = 4;
  }

  // Score updates
  let newHomeScore = gameState.score.home;
  let newAwayScore = gameState.score.away;
  const currentQuarterIndex = Math.min(gameState.clock.quarter - 1, 4); // 0-based, max 4 (OT)

  const newHomeByQuarter = [...gameState.score.homeByQuarter] as [
    number,
    number,
    number,
    number,
    number,
  ];
  const newAwayByQuarter = [...gameState.score.awayByQuarter] as [
    number,
    number,
    number,
    number,
    number,
  ];

  if (isTouchdown) {
    const qIdx = currentQuarterIndex;
    if (isPossessionHome) {
      newHomeScore += 7; // TD + XP
      const prev = newHomeByQuarter[qIdx];
      if (prev !== undefined) newHomeByQuarter[qIdx] = prev + 7;
    } else {
      newAwayScore += 7;
      const prev = newAwayByQuarter[qIdx];
      if (prev !== undefined) newAwayByQuarter[qIdx] = prev + 7;
    }
  }

  // Enhanced play descriptions
  let descriptions: string[];

  if (playType === 'run') {
    if (actualYards <= 0) {
      descriptions = [
        `stuffed at the line for ${actualYards} yards`,
        `tackled in the backfield for ${actualYards} yards`,
        `no gain on the play`,
      ];
    } else if (actualYards <= 3) {
      descriptions = [
        `runs up the middle for ${actualYards} yards`,
        `short gain of ${actualYards} yards`,
        `pushes forward for ${actualYards} yards`,
      ];
    } else if (actualYards <= 10) {
      descriptions = [
        `rushes for ${actualYards} yards`,
        `finds a hole for ${actualYards} yards`,
        `sweep to the ${Math.random() > 0.5 ? 'left' : 'right'} for ${actualYards} yards`,
      ];
    } else {
      descriptions = [
        `breaks through for ${actualYards} yards!`,
        `big run of ${actualYards} yards!`,
        `explodes through the line for ${actualYards} yards!`,
      ];
    }
  } else {
    if (!isComplete) {
      descriptions = [
        'pass incomplete',
        'overthrown, incomplete',
        'dropped by the receiver',
        'knocked away by the defender',
      ];
    } else if (actualYards <= 0) {
      descriptions = [
        `sacked for ${actualYards} yards`,
        `tackled for a loss of ${Math.abs(actualYards)} yards`,
      ];
    } else if (actualYards <= 10) {
      descriptions = [
        `complete for ${actualYards} yards`,
        `short pass for ${actualYards} yards`,
        `finds the receiver for ${actualYards} yards`,
      ];
    } else if (actualYards <= 20) {
      descriptions = [
        `complete for ${actualYards} yards`,
        `throws to the ${Math.random() > 0.5 ? 'sideline' : 'middle'} for ${actualYards} yards`,
        `connects downfield for ${actualYards} yards`,
      ];
    } else {
      descriptions = [
        `deep pass complete for ${actualYards} yards!`,
        `bombs it downfield for ${actualYards} yards!`,
        `huge gain of ${actualYards} yards!`,
      ];
    }
  }

  const description = descriptions[Math.floor(Math.random() * descriptions.length)];

  const result = isTouchdown
    ? 'touchdown'
    : isFirstDown
      ? 'first_down'
      : isComplete
        ? 'complete'
        : 'incomplete';

  const event: SimulationEvent = {
    timestamp: Date.now(),
    gameId: gameState.gameId,
    quarter: gameState.clock.quarter,
    time: formatTime(gameState.clock.timeRemaining),
    eventType: isTouchdown ? 'scoring' : 'play',
    description: `${currentDown}${getOrdinalSuffix(currentDown)} & ${distance} at ${offenseTeamId} ${currentLOS}: ${description}${isFirstDown ? ' - FIRST DOWN!' : ''}${isTouchdown ? ' - TOUCHDOWN!' : ''}`,
    details: {
      playType,
      result,
      yardsGained: actualYards,
      down: currentDown,
      distance,
      yardLine: currentLOS,
      offenseTeamId,
      defenseTeamId,
      isScoring: isTouchdown,
      scoringTeamId: isTouchdown ? offenseTeamId : undefined,
    },
  };

  // Build outcome object with team information for filtering
  const outcomeWithTeamInfo: PlayOutcome = {
    playType,
    result,
    yardsGained: actualYards,
    isFirstDown,
    isTurnover: false,
    isScoring: isTouchdown,
    ...(isTouchdown ? { scoringType: 'touchdown' as const, pointsScored: 7 } : {}),
    ...(isTouchdown ? { scoringTeamId: offenseTeamId } : {}),
    description: event.description,
    timeElapsed,
    offenseTeamId,
    offenseTeamAbbreviation: isPossessionHome ? homeTeam.abbreviation : awayTeam.abbreviation,
    offenseTeamPrimaryColor: isPossessionHome ? homeTeam.primaryColor : awayTeam.primaryColor,
    offenseTeamSecondaryColor: isPossessionHome ? homeTeam.secondaryColor : awayTeam.secondaryColor,
  };

  // Add outcome to details for filtering
  event.details.outcome = outcomeWithTeamInfo;

  const outcome: PlayOutcome = {
    playType,
    result,
    yardsGained: actualYards,
    isFirstDown,
    isTurnover: false,
    isScoring: isTouchdown,
    ...(isTouchdown ? { scoringType: 'touchdown' as const, pointsScored: 7 } : {}),
    ...(isTouchdown ? { scoringTeamId: offenseTeamId } : {}),
    description: event.description,
    timeElapsed,
  };

  // Determine if possession changes (turnover on downs, score, etc.)
  let newPossession = gameState.possession;
  let isKickoff = false;
  let isTurnover = false;
  let turnoverLOS = 0;

  if (isTouchdown) {
    // After touchdown, other team kicks off to scoring team
    isKickoff = true;
    newPossession = gameState.possession
      ? {
          ...gameState.possession,
          teamId: isPossessionHome ? awayTeamId : homeTeamId, // Other team kicks off
          isHome: !isPossessionHome,
          driveNumber: gameState.possession.driveNumber + 1,
          drivePlays: 0,
          driveYards: 0,
          driveStartYardLine: 25,
        }
      : null;
  } else if (currentDown === 4 && !isFirstDown) {
    // Turnover on downs - other team gets ball at current position
    // The opponent takes over at the spot (their field position is flipped)
    isTurnover = true;
    turnoverLOS = Math.min(95, Math.max(5, 100 - newLOS));
    newPossession = gameState.possession
      ? {
          ...gameState.possession,
          teamId: isPossessionHome ? awayTeamId : homeTeamId,
          isHome: !isPossessionHome,
          driveNumber: gameState.possession.driveNumber + 1,
          drivePlays: 0,
          driveYards: 0,
          driveStartYardLine: turnoverLOS,
        }
      : null;

    // Reset down and distance for turnover
    newDown = 1;
    newDistance = 10;
  } else if (newPossession) {
    newPossession = {
      ...newPossession,
      drivePlays: newPossession.drivePlays + 1,
      driveYards: newPossession.driveYards + actualYards,
    };
  }

  // Calculate line of scrimmage and first down marker
  let finalLOS: number;
  let finalFirstDown: number;

  if (isTouchdown || isKickoff) {
    finalLOS = 25;
    finalFirstDown = 35;
  } else if (isTurnover) {
    finalLOS = turnoverLOS;
    finalFirstDown = Math.min(100, turnoverLOS + 10);
  } else {
    finalLOS = newLOS;
    finalFirstDown = Math.min(100, newLOS + newDistance);
  }

  const newState: SimulationGameState = {
    ...gameState,
    clock: {
      ...gameState.clock,
      timeRemaining: newTimeRemaining,
    },
    score: {
      home: newHomeScore,
      away: newAwayScore,
      homeByQuarter: newHomeByQuarter,
      awayByQuarter: newAwayByQuarter,
    },
    possession: newPossession,
    downAndDistance: {
      down: newDown,
      distance: newDistance,
      lineOfScrimmage: finalLOS,
      firstDownMarker: finalFirstDown,
    },
    isKickoff: isKickoff,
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
  const suffixes: string[] = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return suffixes[(v - 20) % 10] ?? suffixes[v] ?? suffixes[0] ?? 'th';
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
  const liveStatusIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // Track current state for async access in executePlayAsync
  const stateRef = useRef(state);
  stateRef.current = state;
  // Track if background games have been resumed after kickoff
  const backgroundGamesResumedRef = useRef(false);

  // Debug: Log state changes
  useEffect(() => {
    console.log('[GamePlay] State changed:', {
      gameId: state.gameId,
      homeTeam: state.homeTeam?.name,
      awayTeam: state.awayTeam?.name,
      userTeamId: state.userTeamId,
      ceremonyPhase: state.ceremonyPhase,
      isLoading: state.isLoading,
    });
  }, [
    state.gameId,
    state.homeTeam,
    state.awayTeam,
    state.userTeamId,
    state.ceremonyPhase,
    state.isLoading,
  ]);

  // Diagnostic: this component's local `plays` array starts empty on every
  // mount (initialState). If it's still empty by the time the game shows
  // real progress (quarter > 1 or a non-zero score), the local play log for
  // whatever happened before this mount is gone — the exact signature behind
  // a game whose saved play-by-play has a gap (see sim-data-integrity-findings
  // memory). This almost always means the page was reloaded/remounted
  // mid-game rather than the game genuinely starting from this point.
  useEffect(() => {
    if (!state.gameState || state.plays.length > 0) return;
    const quarter = state.gameState.clock.quarter;
    const { score } = state.gameState;
    if (quarter > 1 || score.home > 0 || score.away > 0) {
      console.warn(
        '[GamePlay] ⚠️ Local play log is empty but the game already shows progress ' +
          `(quarter=${quarter}, score=${score.home}-${score.away}). This component likely ` +
          'just (re)mounted mid-game — any plays from before this point were never in this ' +
          "session's local state and, if the backend did not persist them in real time, " +
          'will be missing from the saved game.'
      );
    }
  }, [state.gameState, state.plays.length]);

  // Debug: Log ceremonyPhase specifically
  useEffect(() => {
    console.log(
      '[GamePlay] ceremonyPhase changed to:',
      state.ceremonyPhase,
      '| homeTeam:',
      state.homeTeam?.name,
      '| userTeamId:',
      state.userTeamId
    );
  }, [state.ceremonyPhase, state.homeTeam?.name, state.userTeamId]);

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
        return 500; // Fallback to fast if normal is somehow used
      case 'detailed':
        return 4000;
      default:
        return 500; // Default to fast
    }
  }, []);

  /**
   * Initialize a new game
   */
  const initializeGame = useCallback(
    async (
      gameId: string,
      homeTeam: TeamInfo,
      awayTeam: TeamInfo,
      userTeamId: string | null
    ): Promise<void> => {
      console.log('[GamePlay] Initializing game:', {
        gameId,
        homeTeam: homeTeam.name,
        awayTeam: awayTeam.name,
        userTeamId,
      });
      setState((prev) => ({ ...prev, isLoading: true, error: null }));

      try {
        // Fetch week games for scoreboard
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        let weekGames: BackgroundGame[] = [];
        let currentWeek = 1;

        try {
          // Get current season to know the week
          const seasonResponse = await fetch(`${apiUrl}/schedule/season/current`);

          if (seasonResponse.ok) {
            const seasonData = await seasonResponse.json();
            const season = seasonData.success ? seasonData.data.season : seasonData;
            currentWeek = season.currentWeek;

            // Check if the user's game is already in progress and needs reset
            const gameResponse = await fetch(`${apiUrl}/games/${gameId}`);

            if (gameResponse.ok) {
              const gameData = await gameResponse.json();

              if (gameData.success && gameData.data) {
                const userGame = gameData.data;

                // If game is already in progress, reset it so user can start fresh
                if (userGame.status === 'in_progress' || userGame.status === 'completed') {
                  console.log(
                    '[GamePlay] Game is already in progress/completed, resetting for fresh start...'
                  );
                  await fetch(`${apiUrl}/schedule/game/${gameId}/reset`, { method: 'POST' });
                }
              }
            }

            // Get all games for the current week (after potential reset)
            const weekGamesResponse = await fetch(`${apiUrl}/schedule/week/${currentWeek}`);

            if (weekGamesResponse.ok) {
              const weekGamesData = await weekGamesResponse.json();
              console.log('[GamePlay] Week games response:', weekGamesData);

              // Extract games array from the response
              const gamesData = weekGamesData.success ? weekGamesData.data : weekGamesData;
              const games = gamesData.games || gamesData; // Handle both formats
              console.log('[GamePlay] Games extracted:', games);

              // Fetch team info for each game (excluding user's game) and build BackgroundGame objects
              const gamesWithTeams = await Promise.all(
                games
                  .filter((game: { id: string }) => game.id !== gameId) // Exclude user's game
                  .map(
                    async (game: {
                      id: string;
                      homeTeamId: string;
                      awayTeamId: string;
                      status: string;
                      homeScore?: number;
                      awayScore?: number;
                    }) => {
                      try {
                        const [homeTeamRes, awayTeamRes] = await Promise.all([
                          fetch(`${apiUrl}/franchises/${game.homeTeamId}`),
                          fetch(`${apiUrl}/franchises/${game.awayTeamId}`),
                        ]);

                        const homeTeamData = homeTeamRes.ok ? await homeTeamRes.json() : null;
                        const awayTeamData = awayTeamRes.ok ? await awayTeamRes.json() : null;

                        const homeTeamInfo = homeTeamData?.success ? homeTeamData.data : null;
                        const awayTeamInfo = awayTeamData?.success ? awayTeamData.data : null;

                        if (!homeTeamInfo || !awayTeamInfo) return null;

                        return {
                          id: game.id,
                          homeTeamId: game.homeTeamId,
                          awayTeamId: game.awayTeamId,
                          homeTeamName: `${homeTeamInfo.city} ${homeTeamInfo.name}`,
                          homeTeamAbbr: homeTeamInfo.abbreviation,
                          awayTeamName: `${awayTeamInfo.city} ${awayTeamInfo.name}`,
                          awayTeamAbbr: awayTeamInfo.abbreviation,
                          homeScore: game.homeScore || 0,
                          awayScore: game.awayScore || 0,
                          status: game.status as 'scheduled' | 'in_progress' | 'completed',
                        } as BackgroundGame;
                      } catch (err) {
                        console.error('[GamePlay] Error fetching team info for game:', err);
                        return null;
                      }
                    }
                  )
              );

              weekGames = gamesWithTeams.filter((g): g is BackgroundGame => g !== null);
            }
          }
        } catch (err) {
          console.error('[GamePlay] Error fetching week games:', err);
          // Continue with empty week games
        }

        // Initialize team stats (game state will be created after coin toss)
        const initialHomeStats: TeamSimulationStats = {
          teamId: homeTeam.id,
          gameId,
          totalPlays: 0,
          totalYards: 0,
          passingYards: 0,
          rushingYards: 0,
          passingAttempts: 0,
          passingCompletions: 0,
          passingTouchdowns: 0,
          rushingAttempts: 0,
          rushingTouchdowns: 0,
          receivingTouchdowns: 0,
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
          punts: 0,
          fieldGoalAttempts: 0,
          fieldGoalsMade: 0,
          possessions: 0,
        };

        const initialAwayStats: TeamSimulationStats = {
          ...initialHomeStats,
          teamId: awayTeam.id,
        };

        // Set initial state without coin toss result or game state
        // These will be created when user makes coin toss choices
        console.log('[GamePlay] Setting state with:', {
          gameId,
          homeTeamName: homeTeam?.name,
          awayTeamName: awayTeam?.name,
          userTeamId,
        });

        setState({
          ...initialState,
          gameId,
          gameState: null, // Will be created after coin toss
          homeTeam,
          awayTeam,
          userTeamId,
          homeTeamStats: initialHomeStats,
          awayTeamStats: initialAwayStats,
          coinTossResult: null, // Will be created after user chooses
          backgroundGames: weekGames,
          currentWeek,
          ceremonyPhase: 'coin_toss', // Start with coin toss
          isLoading: false,
        });

        playCountRef.current = 0;
        backgroundGamesResumedRef.current = false;
        console.log('[GamePlay] Game initialized, waiting for coin toss', {
          gameId,
          ceremonyPhase: 'coin_toss',
          backgroundGames: weekGames.length,
          currentWeek,
          isLoading: false,
        });

        // Start background game simulation when entering Live game
        // This will start the other games in the week automatically
        if (currentWeek > 0 && gameId) {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
          fetch(`${apiUrl}/schedule/week/${currentWeek}/start-background-simulation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              excludeGameId: gameId,
              simulationSpeed: 'fast',
            }),
          })
            .then((res) => res.json())
            .then((data) => {
              console.log('[GamePlay] Background simulation started on initialize:', data);
              // Immediately pause background games until user's kickoff completes
              return fetch(`${apiUrl}/schedule/week/${currentWeek}/pause-background-simulation`, {
                method: 'POST',
              });
            })
            .then(() => {
              console.log('[GamePlay] Background simulation paused until kickoff');
            })
            .catch((err) => {
              console.error(
                '[GamePlay] Failed to start/pause background simulation on initialize:',
                err
              );
            });
        }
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
   * Handle coin toss choices from user
   */
  const handleCoinTossChoices = useCallback(
    (choices: {
      userCall: 'heads' | 'tails' | null;
      actualResult: 'heads' | 'tails' | null;
      userWonToss: boolean;
      decision: 'receive' | 'defer';
    }) => {
      console.log('[GamePlay] handleCoinTossChoices called with choices:', choices);

      // Safety check: if essential game data is missing, attempt to recover
      // Note: userTeamId can be null (spectator mode) - that's OK
      setState((prev) => {
        if (!prev.gameId || !prev.homeTeam || !prev.awayTeam) {
          console.error('[GamePlay] Cannot create coin toss result: missing game data. State:', {
            gameId: prev.gameId,
            homeTeam: prev.homeTeam?.name,
            awayTeam: prev.awayTeam?.name,
            userTeamId: prev.userTeamId,
          });
          console.log('[GamePlay] Attempting to recover by reinitializing...');
          return prev;
        }

        const { homeTeam, awayTeam, userTeamId, gameId } = prev;

        // Determine which team won the toss
        // In spectator mode (userTeamId is null), treat the home team as the user's team
        const userIsHome = userTeamId ? userTeamId === homeTeam.id : true;
        const homeWinsToss = userIsHome ? choices.userWonToss : !choices.userWonToss;
        const winningTeamId = homeWinsToss ? homeTeam.id : awayTeam.id;

        // Determine who receives based on the winner's decision
        const winnerReceives = choices.decision === 'receive';
        const homeReceivesFirst = homeWinsToss ? winnerReceives : !winnerReceives;

        const receivingTeamId = homeReceivesFirst ? homeTeam.id : awayTeam.id;
        const kickingTeamId = homeReceivesFirst ? awayTeam.id : homeTeam.id;
        const initialPossessionTeamId = receivingTeamId;

        // Create coin toss result
        const coinTossResult: CoinTossResult = {
          winningTeamId,
          homeWins: homeWinsToss,
          decision: choices.decision,
          receivingTeamId,
          kickingTeamId,
        };

        // Create initial game state now that we have the coin toss result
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
            teamId: initialPossessionTeamId,
            isHome: homeReceivesFirst,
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
          receivingTeamId,
          homeTimeouts: 3,
          awayTimeouts: 3,
          homeChallenges: 2,
          awayChallenges: 2,
        };

        console.log('[GamePlay] Coin toss result created', {
          choices,
          coinTossResult,
          homeReceivesFirst,
        });

        return {
          ...prev,
          coinTossResult,
          gameState: initialGameState,
        };
      });
    },
    []
  );

  /**
   * Execute a single play
   */
  const executePlay = useCallback(() => {
    setState((prev) => {
      if (!prev.gameState || !prev.homeTeam || !prev.awayTeam) return prev;

      // Don't execute plays if game is paused (waiting for decision)
      if (prev.isPaused || prev.isAwaitingDecision) {
        return prev;
      }

      if (prev.gameState.phase === 'game_over') {
        // Stop the interval when game is over
        if (playIntervalRef.current) {
          clearInterval(playIntervalRef.current);
          playIntervalRef.current = null;
        }

        // Stop the live status polling when game is over
        if (liveStatusIntervalRef.current) {
          clearInterval(liveStatusIntervalRef.current);
          liveStatusIntervalRef.current = null;
        }

        // Log current state of all background games
        console.log('=== GAME OVER - BACKGROUND GAMES STATUS ===');
        console.log(`User's game finished. Week ${prev.currentWeek}`);
        console.log(`Background games status (${prev.backgroundGames.length} games):`);
        prev.backgroundGames.forEach((game, index) => {
          console.log(
            `  [${index + 1}] ${game.awayTeamAbbr} @ ${game.homeTeamAbbr}: ${game.awayScore}-${game.homeScore} | Status: ${game.status} | Q${game.quarter || '?'} ${game.timeRemaining ? `${Math.floor(game.timeRemaining / 60)}:${(game.timeRemaining % 60).toString().padStart(2, '0')}` : 'N/A'}`
          );
        });
        console.log('==========================================');

        // Accelerate background simulation to finish quickly
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        if (prev.currentWeek > 0) {
          fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/accelerate-background-simulation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ simulationSpeed: 'very_fast' }),
          })
            .then((res) => res.json())
            .then((data) => {
              console.log('[GamePlay] Background simulation accelerated to fast speed:', data);
            })
            .catch((err) => {
              console.error('[GamePlay] Failed to accelerate background simulation:', err);
            });
        }

        return { ...prev, isPlaying: false };
      }

      // Check for auto-punt situation BEFORE generating play
      const isPossessionHome = prev.gameState.possession?.isHome ?? true;
      const currentDown = prev.gameState.downAndDistance?.down ?? 1;
      const isFourthDown = currentDown === 4;

      if (isFourthDown) {
        const yardLine = prev.gameState.downAndDistance?.lineOfScrimmage ?? 25;
        const distance = prev.gameState.downAndDistance?.distance ?? 10;
        const possessionTeamId = isPossessionHome ? prev.homeTeam?.id : prev.awayTeam?.id;
        const isUserTeamPossession = possessionTeamId === prev.userTeamId;
        const yardsToEndzone = isPossessionHome ? 100 - yardLine : yardLine;

        // Check if in field goal range (within 55 yards of opponent's endzone)
        const isInFieldGoalRange = yardsToEndzone <= 38; // 55 yard kick = 38 yards from endzone + 17 for holder

        // Realistic 4th down decision logic:
        // Auto decision for opponent teams:
        // - Try field goal if in range (≤ 38 yards from endzone)
        // - Otherwise punt
        //
        // For user team, show modal only in "go for it" situations:
        // - In field goal range OR
        // - Very short yardage (≤ 2 yards) OR
        // - In opponent territory AND short yardage (< 50 yards to go AND ≤ 4 yards needed)
        //
        // Auto-punt in all other cases (own territory with > 2 yards to go)
        const shouldAutoPunt = !isUserTeamPossession
          ? !isInFieldGoalRange // Opponent: punt if NOT in FG range
          : yardsToEndzone > 50 && distance > 2; // User: auto-punt in own territory unless very short

        const shouldAutoFieldGoal = !isUserTeamPossession && isInFieldGoalRange;

        if (shouldAutoFieldGoal) {
          // Execute auto-field goal for opponent team
          const offenseTeamId = isPossessionHome ? prev.homeTeam.id : prev.awayTeam.id;
          const offenseTeamAbbr = isPossessionHome
            ? prev.homeTeam.abbreviation
            : prev.awayTeam.abbreviation;
          const fgDistance = yardsToEndzone + 17; // Distance to endzone plus holder
          const isGood = Math.random() < Math.max(0.3, 0.95 - (fgDistance - 20) * 0.015); // Better % for shorter kicks

          const newScore = { ...prev.gameState.score };
          const currentQuarterIndex = Math.min(prev.gameState.clock.quarter - 1, 4);

          const newHomeByQuarter = [...prev.gameState.score.homeByQuarter] as [
            number,
            number,
            number,
            number,
            number,
          ];
          const newAwayByQuarter = [...prev.gameState.score.awayByQuarter] as [
            number,
            number,
            number,
            number,
            number,
          ];

          const qIdx = currentQuarterIndex;
          if (isGood) {
            if (isPossessionHome) {
              newScore.home += 3;
              const prev = newHomeByQuarter[qIdx];
              if (prev !== undefined) newHomeByQuarter[qIdx] = prev + 3;
            } else {
              newScore.away += 3;
              const prev = newAwayByQuarter[qIdx];
              if (prev !== undefined) newAwayByQuarter[qIdx] = prev + 3;
            }
          }

          newScore.homeByQuarter = newHomeByQuarter;
          newScore.awayByQuarter = newAwayByQuarter;

          const fgEvent: SimulationEvent = {
            timestamp: Date.now(),
            gameId: prev.gameState.gameId,
            quarter: prev.gameState.clock.quarter,
            time: formatTime(prev.gameState.clock.timeRemaining),
            eventType: isGood ? 'scoring' : 'play',
            description: `${offenseTeamAbbr} ${fgDistance}-yard field goal ${isGood ? 'is GOOD' : 'is NO GOOD'}`,
            details: {
              playType: 'field_goal',
              result: isGood ? 'field_goal_good' : 'field_goal_miss',
              yardsGained: fgDistance,
              distance: fgDistance,
              points: isGood ? 3 : 0,
              isScoring: isGood,
              scoringTeamId: isGood ? offenseTeamId : undefined,
              down: prev.gameState.downAndDistance?.down ?? 4,
              yardLine: prev.gameState.downAndDistance?.lineOfScrimmage ?? 80,
            },
          };

          const fgOutcome: PlayOutcome = {
            playType: 'field_goal',
            result: isGood ? 'field_goal_good' : 'field_goal_miss',
            yardsGained: fgDistance,
            isFirstDown: false,
            isTurnover: false,
            isScoring: isGood,
            ...(isGood ? { scoringType: 'field_goal' as const, pointsScored: 3 } : {}),
            ...(isGood ? { scoringTeamId: offenseTeamId } : {}),
            description: `Field goal ${isGood ? 'good' : 'missed'}: ${fgDistance} yards`,
            timeElapsed: 15,
          };

          // Change possession and reset down/distance
          const newPossession = prev.gameState.possession
            ? {
                ...prev.gameState.possession,
                teamId: isPossessionHome ? (prev.awayTeam?.id ?? '') : (prev.homeTeam?.id ?? ''),
                isHome: !isPossessionHome,
                driveNumber: prev.gameState.possession.driveNumber + 1,
                drivePlays: 0,
                driveYards: 0,
                driveStartYardLine: 25,
              }
            : null;

          const autoFGState: SimulationGameState = {
            ...prev.gameState,
            score: newScore,
            possession: newPossession,
            downAndDistance: {
              down: 1,
              distance: 10,
              lineOfScrimmage: 25,
              firstDownMarker: 35,
            },
            clock: {
              ...prev.gameState.clock,
              timeRemaining: Math.max(0, prev.gameState.clock.timeRemaining - 15),
            },
          };

          playCountRef.current += 1;

          // Update stats for field goal
          let updatedHomeStats = isPossessionHome
            ? {
                ...prev.homeTeamStats!,
                fieldGoalAttempts: prev.homeTeamStats!.fieldGoalAttempts + 1,
                fieldGoalsMade: prev.homeTeamStats!.fieldGoalsMade + (isGood ? 1 : 0),
              }
            : prev.homeTeamStats;
          let updatedAwayStats = !isPossessionHome
            ? {
                ...prev.awayTeamStats!,
                fieldGoalAttempts: prev.awayTeamStats!.fieldGoalAttempts + 1,
                fieldGoalsMade: prev.awayTeamStats!.fieldGoalsMade + (isGood ? 1 : 0),
              }
            : prev.awayTeamStats;

          // Track possessions - receiving team gains possession after field goal
          const _receivingTeamId = isPossessionHome ? prev.awayTeam?.id : prev.homeTeam?.id;
          if (_receivingTeamId === prev.homeTeam?.id && updatedHomeStats) {
            updatedHomeStats = {
              ...updatedHomeStats,
              possessions: updatedHomeStats.possessions + 1,
            };
          } else if (updatedAwayStats) {
            updatedAwayStats = {
              ...updatedAwayStats,
              possessions: updatedAwayStats.possessions + 1,
            };
          }

          return {
            ...prev,
            gameState: autoFGState,
            plays: [...prev.plays, fgEvent],
            lastPlayOutcome: fgOutcome,
            homeTeamStats: updatedHomeStats,
            awayTeamStats: updatedAwayStats,
          };
        }

        if (shouldAutoPunt) {
          // Execute auto-punt
          const offenseTeamId = isPossessionHome ? prev.homeTeam.id : prev.awayTeam.id;
          const offenseTeamAbbr = isPossessionHome
            ? prev.homeTeam.abbreviation
            : prev.awayTeam.abbreviation;
          const defenseTeamAbbr = isPossessionHome
            ? prev.awayTeam.abbreviation
            : prev.homeTeam.abbreviation;
          const puntDistance = 40 + Math.floor(Math.random() * 15);

          // Calculate where ball lands:
          // - Punt goes backwards from attack direction
          // - Ball lands at: yardLine - puntDistance
          // - If in endzone (< 0), it's a touchback (receiving team starts at 25)
          // - Otherwise, receiving team gets ball at: 100 - ballLandsAt (opposite field position)
          const ballLandsAt = yardLine - puntDistance;
          const isTouchback = ballLandsAt <= 0;
          const returnYards = isTouchback ? 0 : Math.floor(Math.random() * 10);
          const startingYardLine = isTouchback ? 25 : Math.min(35, 100 - ballLandsAt + returnYards);

          const puntEvent: SimulationEvent = {
            timestamp: Date.now(),
            gameId: prev.gameState.gameId,
            quarter: prev.gameState.clock.quarter,
            time: formatTime(prev.gameState.clock.timeRemaining),
            eventType: 'play',
            description: isTouchback
              ? `${offenseTeamAbbr} punts ${puntDistance} yards. Touchback. ${defenseTeamAbbr} starts at the 25-yard line.`
              : `${offenseTeamAbbr} punts ${puntDistance} yards. ${defenseTeamAbbr} returns for ${returnYards} yards to the ${startingYardLine}-yard line.`,
            details: {
              playType: 'punt',
              result: 'punt',
              yardsGained: puntDistance,
              puntDistance,
              returnYards,
              startingYardLine,
              down: prev.gameState.downAndDistance?.down ?? 4,
              yardLine: yardLine,
              offenseTeamId,
            },
          };

          const puntOutcome: PlayOutcome = {
            playType: 'punt',
            result: 'return',
            yardsGained: puntDistance,
            isFirstDown: false,
            isTurnover: false,
            isScoring: false,
            description: `Punt: ${puntDistance} yards`,
            timeElapsed: 12,
          };

          // Change possession and reset down/distance
          const newPossession = prev.gameState.possession
            ? {
                ...prev.gameState.possession,
                teamId: isPossessionHome ? (prev.awayTeam?.id ?? '') : (prev.homeTeam?.id ?? ''),
                isHome: !isPossessionHome,
                driveNumber: prev.gameState.possession.driveNumber + 1,
                drivePlays: 0,
                driveYards: 0,
                driveStartYardLine: 25,
              }
            : null;

          const autoPuntState: SimulationGameState = {
            ...prev.gameState,
            possession: newPossession,
            downAndDistance: {
              down: 1,
              distance: 10,
              lineOfScrimmage: 25,
              firstDownMarker: 35,
            },
            clock: {
              ...prev.gameState.clock,
              timeRemaining: Math.max(0, prev.gameState.clock.timeRemaining - 12),
            },
          };

          playCountRef.current += 1;

          // Update stats for punt
          let updatedHomeStats = isPossessionHome
            ? { ...prev.homeTeamStats!, punts: prev.homeTeamStats!.punts + 1 }
            : prev.homeTeamStats;
          let updatedAwayStats = !isPossessionHome
            ? { ...prev.awayTeamStats!, punts: prev.awayTeamStats!.punts + 1 }
            : prev.awayTeamStats;

          // Track possessions - receiving team gains possession after punt
          const _receivingTeamId2 = isPossessionHome ? prev.awayTeam?.id : prev.homeTeam?.id;
          if (_receivingTeamId2 === prev.homeTeam?.id && updatedHomeStats) {
            updatedHomeStats = {
              ...updatedHomeStats,
              possessions: updatedHomeStats.possessions + 1,
            };
          } else if (updatedAwayStats) {
            updatedAwayStats = {
              ...updatedAwayStats,
              possessions: updatedAwayStats.possessions + 1,
            };
          }

          return {
            ...prev,
            gameState: autoPuntState,
            plays: [...prev.plays, puntEvent],
            lastPlayOutcome: puntOutcome,
            homeTeamStats: updatedHomeStats,
            awayTeamStats: updatedAwayStats,
          };
        }
      }

      const { event, outcome, newState } = generateMockPlay(
        prev.gameState,
        playCountRef.current,
        prev.homeTeam.id,
        prev.awayTeam.id,
        prev.homeTeam,
        prev.awayTeam
      );

      playCountRef.current += 1;

      // Update team stats
      let newHomeStats = prev.homeTeamStats;
      let newAwayStats = prev.awayTeamStats;

      if (newHomeStats && newAwayStats) {
        const offenseStats = isPossessionHome ? newHomeStats : newAwayStats;
        const isPass = outcome.playType === 'pass';
        const isRun = outcome.playType === 'run';
        const isTD = outcome.result === 'touchdown';

        const updatedOffenseStats = {
          ...offenseStats,
          totalPlays: offenseStats.totalPlays + 1,
          totalYards: offenseStats.totalYards + outcome.yardsGained,
          passingYards: isPass
            ? offenseStats.passingYards + outcome.yardsGained
            : offenseStats.passingYards,
          rushingYards: !isPass
            ? offenseStats.rushingYards + outcome.yardsGained
            : offenseStats.rushingYards,
          passingAttempts: isPass ? offenseStats.passingAttempts + 1 : offenseStats.passingAttempts,
          passingCompletions:
            isPass && outcome.result === 'complete'
              ? offenseStats.passingCompletions + 1
              : offenseStats.passingCompletions,
          passingTouchdowns:
            isPass && isTD ? offenseStats.passingTouchdowns + 1 : offenseStats.passingTouchdowns,
          rushingAttempts: !isPass
            ? offenseStats.rushingAttempts + 1
            : offenseStats.rushingAttempts,
          rushingTouchdowns:
            isRun && isTD ? offenseStats.rushingTouchdowns + 1 : offenseStats.rushingTouchdowns,
          receivingTouchdowns:
            isPass && isTD
              ? offenseStats.receivingTouchdowns + 1
              : offenseStats.receivingTouchdowns,
          firstDowns: outcome.isFirstDown ? offenseStats.firstDowns + 1 : offenseStats.firstDowns,
        };

        if (isPossessionHome) {
          newHomeStats = updatedOffenseStats;
        } else {
          newAwayStats = updatedOffenseStats;
        }
      }

      // Track possessions - increment when possession changes
      const previousPossessionTeamId = prev.gameState.possession?.teamId;
      const newPossessionTeamId = newState.possession?.teamId;

      if (newPossessionTeamId && previousPossessionTeamId !== newPossessionTeamId) {
        // Possession changed - increment for the team gaining possession
        if (newPossessionTeamId === prev.homeTeam?.id && newHomeStats) {
          newHomeStats = { ...newHomeStats, possessions: newHomeStats.possessions + 1 };
        } else if (newAwayStats) {
          newAwayStats = { ...newAwayStats, possessions: newAwayStats.possessions + 1 };
        }
      }

      // Check for quarter change
      if (newState.clock.timeRemaining <= 0 && newState.clock.quarter < 4) {
        newState.clock.quarter = (newState.clock.quarter + 1) as 1 | 2 | 3 | 4;
        newState.clock.timeRemaining = 900;
      }

      // 4th down decision logic for user's team (only show prompt for non-auto-punt situations)
      // Auto-punt was already handled above, so this only checks if we need to show the prompt
      const nextDown = newState.downAndDistance?.down ?? 1;
      const isNextFourthDown = nextDown === 4;
      const nextYardLine = newState.downAndDistance?.lineOfScrimmage ?? 25;
      const nextDistance = newState.downAndDistance?.distance ?? 10;

      // Determine which team has possession in the NEW state
      const nextIsPossessionHome = newState.possession?.isHome ?? true;
      const nextPossessionTeamId = nextIsPossessionHome ? prev.homeTeam?.id : prev.awayTeam?.id;
      const isNextUserTeamPossession = nextPossessionTeamId === prev.userTeamId;

      // Check if next play will need a decision
      const nextYardsToEndzone = nextIsPossessionHome ? 100 - nextYardLine : nextYardLine;

      // Field goal is possible when team is within ~55 yards of opponent's endzone (38 yards + 17 for holder)
      const isInFieldGoalRange = nextYardsToEndzone <= 38;

      // Auto-punt logic matching the executePlay logic
      // Auto-punt in own territory (>50 yards) unless very short yardage (≤2 yards)
      const willAutoPunt =
        !isNextUserTeamPossession || (nextYardsToEndzone > 50 && nextDistance > 2);

      let shouldShowPrompt = false;
      let tacticalPrompt: TacticalPrompt | null = null;

      // Only show prompt if:
      // 1. Next down is 4th down
      // 2. It's the user's team
      // 3. Not in an obvious punt situation (in FG range, short yardage, or opponent territory)
      // 4. NOT simulating instantly (auto-decide during instant simulation)
      if (
        isNextFourthDown &&
        isNextUserTeamPossession &&
        !willAutoPunt &&
        !prev.isSimulatingInstantly
      ) {
        shouldShowPrompt = true;

        // Calculate field goal distance (yards to endzone + 17 for snap/holder)
        const fieldGoalDistance = nextYardsToEndzone + 17;

        tacticalPrompt = {
          type: 'fourth_down',
          message: `4th Down Decision${isInFieldGoalRange ? ' (Field Goal Range)' : ''}`,
          options: [
            { id: 'go_for_it', label: 'Go for it', description: 'Try to convert the 4th down' },
            { id: 'punt', label: 'Punt', description: 'Punt the ball to the other team' },
            ...(isInFieldGoalRange
              ? [
                  {
                    id: 'field_goal',
                    label: 'Field Goal',
                    description: `Attempt a ${fieldGoalDistance}-yard field goal`,
                  },
                ]
              : []),
          ],
        };
      }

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
   * Execute a single play via backend API (async version)
   * This replaces the setState callback pattern with fully async execution
   */
  const executePlayAsync = useCallback(async () => {
    // Get current state from ref for immediate access
    const currentState = stateRef.current;

    if (!currentState.gameState || !currentState.homeTeam || !currentState.awayTeam) {
      return;
    }

    // Don't execute plays if game is paused (waiting for decision)
    if (currentState.isPaused || currentState.isAwaitingDecision) {
      return;
    }

    // Check if time has expired (4th quarter, 0 seconds remaining)
    if (
      currentState.gameState.clock?.quarter === 4 &&
      currentState.gameState.clock.timeRemaining <= 0
    ) {
      console.log('[GamePlay] Time expired in Q4, ending game');
      setState((prev) => ({
        ...prev,
        gameState: prev.gameState
          ? {
              ...prev.gameState,
              phase: 'game_over' as GamePhase,
            }
          : null,
        isPlaying: false,
      }));
      return;
    }

    // Resume background games on first play after kickoff (if game is playing and not simulating instantly)
    if (
      !backgroundGamesResumedRef.current &&
      currentState.isPlaying &&
      !currentState.isPaused &&
      !currentState.isSimulatingInstantly
    ) {
      backgroundGamesResumedRef.current = true;
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      fetch(`${apiUrl}/schedule/week/${currentState.currentWeek}/resume-background-simulation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulationSpeed: 'normal' }),
      })
        .then(() => {
          console.log('[GamePlay] Background games resumed after kickoff');
        })
        .catch((err) => {
          console.error('[GamePlay] Failed to resume background games:', err);
        });
    }

    // Handle game over
    if (currentState.gameState.phase === 'game_over') {
      // Stop the timeout when game is over
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }

      // Stop the live status polling when game is over
      if (liveStatusIntervalRef.current) {
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
      }

      // Log current state of all background games
      console.log('=== GAME OVER - BACKGROUND GAMES STATUS ===');
      console.log(`User's game finished. Week ${currentState.currentWeek}`);
      console.log(`Background games status (${currentState.backgroundGames.length} games):`);
      currentState.backgroundGames.forEach((game, index) => {
        console.log(
          `  [${index + 1}] ${game.awayTeamAbbr} @ ${game.homeTeamAbbr}: ${game.awayScore}-${game.homeScore} | Status: ${game.status} | Q${game.quarter || '?'} ${game.timeRemaining ? `${Math.floor(game.timeRemaining / 60)}:${(game.timeRemaining % 60).toString().padStart(2, '0')}` : 'N/A'}`
        );
      });
      console.log('==========================================');

      // Accelerate background simulation to finish quickly
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      if (currentState.currentWeek > 0) {
        fetch(
          `${apiUrl}/schedule/week/${currentState.currentWeek}/accelerate-background-simulation`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ simulationSpeed: 'very_fast' }),
          }
        )
          .then((res) => res.json())
          .then((data) => {
            console.log('[GamePlay] Background simulation accelerated to fast speed:', data);
          })
          .catch((err) => {
            console.error('[GamePlay] Failed to accelerate background simulation:', err);
          });
      }

      setState((prev) => ({ ...prev, isPlaying: false }));
      return;
    }

    // Check for 4th down auto-punt/FG situations
    const isPossessionHome = currentState.gameState.possession?.isHome ?? true;
    const currentDown = currentState.gameState.downAndDistance?.down ?? 1;
    const isFourthDown = currentDown === 4;

    let tacticalDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined;

    // Check if there's a pending tactical decision from user input
    if (currentState.pendingTacticalDecision) {
      tacticalDecision = currentState.pendingTacticalDecision;
      // Clear the pending decision
      setState((prev) => {
        const { pendingTacticalDecision: _p, ...rest } = prev;
        return rest as GamePlayState;
      });
    } else if (isFourthDown) {
      const yardLine = currentState.gameState.downAndDistance?.lineOfScrimmage ?? 25;
      const distance = currentState.gameState.downAndDistance?.distance ?? 10;
      const possessionTeamId = isPossessionHome
        ? currentState.homeTeam?.id
        : currentState.awayTeam?.id;
      const isUserTeamPossession = possessionTeamId === currentState.userTeamId;
      const yardsToEndzone = isPossessionHome ? 100 - yardLine : yardLine;

      // Check if in field goal range (within 55 yards of opponent's endzone)
      const isInFieldGoalRange = yardsToEndzone <= 38;

      // Auto-punt logic
      const shouldAutoPunt = !isUserTeamPossession
        ? !isInFieldGoalRange // Opponent: punt if NOT in FG range
        : yardsToEndzone > 50 && distance > 2; // User: auto-punt in own territory unless very short

      const shouldAutoFieldGoal = !isUserTeamPossession && isInFieldGoalRange;

      // Handle auto-decisions
      if (shouldAutoFieldGoal) {
        tacticalDecision = 'field_goal';
      } else if (shouldAutoPunt) {
        tacticalDecision = 'punt';
      } else {
        // User's team, in "go for it" situation.
        const promptOptions = [
          { id: 'go_for_it', label: 'Go for it', description: 'Try to convert the 4th down' },
          { id: 'punt', label: 'Punt', description: 'Punt the ball to the other team' },
          ...(isInFieldGoalRange
            ? [
                {
                  id: 'field_goal',
                  label: 'Field Goal',
                  description: `Attempt a ${yardsToEndzone + 17}-yard field goal`,
                },
              ]
            : []),
        ];

        if (currentState.aiDecisionMaker) {
          // AI mode is already on: resolve inline, never pause the loop. This is a
          // safety net — the look-ahead in executePlayAsync's setState below should
          // already have set pendingTacticalDecision for this exact play.
          const myScore = isPossessionHome
            ? currentState.gameState.score.home
            : currentState.gameState.score.away;
          const oppScore = isPossessionHome
            ? currentState.gameState.score.away
            : currentState.gameState.score.home;
          tacticalDecision = makeAiTacticalDecision(
            isPossessionHome,
            yardLine,
            distance,
            myScore,
            oppScore,
            currentState.gameState.clock.quarter,
            currentState.gameState.clock.timeRemaining,
            promptOptions
          ) as 'punt' | 'field_goal' | 'go_for_it';
        } else {
          // Show prompt and wait for the user's explicit decision.
          setState((prev) => ({
            ...prev,
            isPaused: true,
            isAwaitingDecision: true,
            tacticalPrompt: {
              type: 'fourth_down',
              message: `4th Down Decision${isInFieldGoalRange ? ' (Field Goal Range)' : ''}`,
              options: promptOptions,
            },
          }));
          return; // Stop execution, waiting for user decision
        }
      }
    }

    // Determine play type
    let playType: 'run' | 'pass' | 'punt' | 'field_goal' = 'pass';
    if (tacticalDecision === 'punt') {
      playType = 'punt';
    } else if (tacticalDecision === 'field_goal') {
      playType = 'field_goal';
    } else if (tacticalDecision === 'go_for_it') {
      // Random choice between run and pass for 4th down conversions
      playType = Math.random() < 0.47 ? 'run' : 'pass';
    } else {
      // Normal play - 53% pass, 47% run (NFL realistic)
      playType = Math.random() < 0.53 ? 'pass' : 'run';
    }

    // Call backend API with team information
    const result = await executeBackendPlay(
      currentState.gameState.gameId,
      playType,
      tacticalDecision,
      currentState.homeTeam,
      currentState.awayTeam,
      {
        teamId: isPossessionHome ? currentState.homeTeam.id : currentState.awayTeam.id,
        isHome: isPossessionHome,
      }
    );

    if (!result) {
      console.error('[GamePlay] Backend play execution failed, falling back to mock');
      // Fallback to mock generation if backend fails
      const { event, outcome, newState } = generateMockPlay(
        currentState.gameState,
        playCountRef.current,
        currentState.homeTeam.id,
        currentState.awayTeam.id,
        currentState.homeTeam,
        currentState.awayTeam
      );

      playCountRef.current += 1;

      // Update stats
      let newHomeStats = currentState.homeTeamStats;
      let newAwayStats = currentState.awayTeamStats;

      if (newHomeStats && newAwayStats) {
        const offenseStats = isPossessionHome ? newHomeStats : newAwayStats;
        const isPass = outcome.playType === 'pass';
        const isRun = outcome.playType === 'run';
        const isTD = outcome.result === 'touchdown';

        const updatedOffenseStats = {
          ...offenseStats,
          totalPlays: offenseStats.totalPlays + 1,
          totalYards: offenseStats.totalYards + outcome.yardsGained,
          passingYards: isPass
            ? offenseStats.passingYards + outcome.yardsGained
            : offenseStats.passingYards,
          rushingYards: !isPass
            ? offenseStats.rushingYards + outcome.yardsGained
            : offenseStats.rushingYards,
          passingAttempts: isPass ? offenseStats.passingAttempts + 1 : offenseStats.passingAttempts,
          passingCompletions:
            isPass && outcome.result === 'complete'
              ? offenseStats.passingCompletions + 1
              : offenseStats.passingCompletions,
          passingTouchdowns:
            isPass && isTD ? offenseStats.passingTouchdowns + 1 : offenseStats.passingTouchdowns,
          rushingAttempts: !isPass
            ? offenseStats.rushingAttempts + 1
            : offenseStats.rushingAttempts,
          rushingTouchdowns:
            isRun && isTD ? offenseStats.rushingTouchdowns + 1 : offenseStats.rushingTouchdowns,
          receivingTouchdowns:
            isPass && isTD
              ? offenseStats.receivingTouchdowns + 1
              : offenseStats.receivingTouchdowns,
          firstDowns: outcome.isFirstDown ? offenseStats.firstDowns + 1 : offenseStats.firstDowns,
        };

        if (isPossessionHome) {
          newHomeStats = updatedOffenseStats;
        } else {
          newAwayStats = updatedOffenseStats;
        }
      }

      // Track possessions
      const previousPossessionTeamId = currentState.gameState.possession?.teamId;
      const newPossessionTeamId = newState.possession?.teamId;

      if (newPossessionTeamId && previousPossessionTeamId !== newPossessionTeamId) {
        if (newPossessionTeamId === currentState.homeTeam?.id && newHomeStats) {
          newHomeStats = { ...newHomeStats, possessions: newHomeStats.possessions + 1 };
        } else if (newAwayStats) {
          newAwayStats = { ...newAwayStats, possessions: newAwayStats.possessions + 1 };
        }
      }

      setState((prev) => ({
        ...prev,
        gameState: newState,
        plays: [...prev.plays, event],
        lastPlayOutcome: outcome,
        homeTeamStats: newHomeStats,
        awayTeamStats: newAwayStats,
      }));

      return;
    }

    const { event, outcome, newState } = result;

    // Update stats from backend result
    let newHomeStats = currentState.homeTeamStats;
    let newAwayStats = currentState.awayTeamStats;

    if (newHomeStats && newAwayStats) {
      const isPass = event.details.playType === 'pass';
      const isRun = event.details.playType === 'run';
      const isTD = outcome.isScoring && outcome.scoringType === 'touchdown';
      const isFieldGoal = outcome.isScoring && outcome.scoringType === 'field_goal';
      const isPunt = event.details.playType === 'punt';

      const updatedOffenseStats = isPossessionHome ? { ...newHomeStats } : { ...newAwayStats };

      updatedOffenseStats.totalPlays += 1;
      updatedOffenseStats.totalYards += outcome.yardsGained;

      if (isPass) {
        updatedOffenseStats.passingAttempts += 1;
        if (event.details.result === 'complete') {
          updatedOffenseStats.passingCompletions += 1;
        }
        updatedOffenseStats.passingYards += outcome.yardsGained;
        if (isTD) {
          updatedOffenseStats.passingTouchdowns += 1;
          updatedOffenseStats.receivingTouchdowns += 1;
        }
      } else if (isRun) {
        updatedOffenseStats.rushingAttempts += 1;
        updatedOffenseStats.rushingYards += outcome.yardsGained;
        if (isTD) {
          updatedOffenseStats.rushingTouchdowns += 1;
        }
      } else if (isPunt) {
        updatedOffenseStats.punts += 1;
      } else if (isFieldGoal) {
        updatedOffenseStats.fieldGoalAttempts += 1;
        if (event.details.result === 'field_goal_good') {
          updatedOffenseStats.fieldGoalsMade += 1;
        }
      }

      if (outcome.isFirstDown) {
        updatedOffenseStats.firstDowns += 1;
      }

      if (isPossessionHome) {
        newHomeStats = updatedOffenseStats;
      } else {
        newAwayStats = updatedOffenseStats;
      }
    }

    // Track possessions
    const previousPossessionTeamId = currentState.gameState.possession?.teamId;
    const newPossessionTeamId = newState.possession?.teamId;

    if (newPossessionTeamId && previousPossessionTeamId !== newPossessionTeamId) {
      if (newPossessionTeamId === currentState.homeTeam?.id && newHomeStats) {
        newHomeStats = { ...newHomeStats, possessions: newHomeStats.possessions + 1 };
      } else if (newAwayStats) {
        newAwayStats = { ...newAwayStats, possessions: newAwayStats.possessions + 1 };
      }
    }

    // Check for quarter change
    const updatedNewState = { ...newState };
    if (updatedNewState.clock.timeRemaining <= 0 && updatedNewState.clock.quarter < 4) {
      updatedNewState.clock.quarter = (updatedNewState.clock.quarter + 1) as 1 | 2 | 3 | 4;
      updatedNewState.clock.timeRemaining = 900;
    }

    // Check for next 4th down prompt
    const nextDown = updatedNewState.downAndDistance?.down ?? 1;
    const isNextFourthDown = nextDown === 4;
    const nextYardLine = updatedNewState.downAndDistance?.lineOfScrimmage ?? 25;
    const nextDistance = updatedNewState.downAndDistance?.distance ?? 10;

    const nextIsPossessionHome = updatedNewState.possession?.isHome ?? true;
    const nextPossessionTeamId = nextIsPossessionHome
      ? currentState.homeTeam?.id
      : currentState.awayTeam?.id;
    const isNextUserTeamPossession = nextPossessionTeamId === currentState.userTeamId;

    const nextYardsToEndzone = nextIsPossessionHome ? 100 - nextYardLine : nextYardLine;
    const isInFieldGoalRange = nextYardsToEndzone <= 38;
    const willAutoPunt = !isNextUserTeamPossession || (nextYardsToEndzone > 50 && nextDistance > 2);

    let shouldShowPrompt = false;
    let tacticalPrompt: TacticalPrompt | null = null;
    let aiResolvedDecision: 'punt' | 'field_goal' | 'go_for_it' | undefined;

    if (
      isNextFourthDown &&
      isNextUserTeamPossession &&
      !willAutoPunt &&
      !currentState.isSimulatingInstantly
    ) {
      const fieldGoalDistance = nextYardsToEndzone + 17;
      const promptOptions = [
        { id: 'go_for_it', label: 'Go for it', description: 'Try to convert the 4th down' },
        { id: 'punt', label: 'Punt', description: 'Punt the ball to the other team' },
        ...(isInFieldGoalRange
          ? [
              {
                id: 'field_goal',
                label: 'Field Goal',
                description: `Attempt a ${fieldGoalDistance}-yard field goal`,
              },
            ]
          : []),
      ];

      if (currentState.aiDecisionMaker) {
        // AI mode is already on: resolve the decision right now instead of pausing
        // and waiting for a separate effect to catch up. isPaused must only ever be
        // set by a deliberate user action (see docs/BACKLOG.md).
        const myScore = nextIsPossessionHome
          ? updatedNewState.score.home
          : updatedNewState.score.away;
        const oppScore = nextIsPossessionHome
          ? updatedNewState.score.away
          : updatedNewState.score.home;
        aiResolvedDecision = makeAiTacticalDecision(
          nextIsPossessionHome,
          nextYardLine,
          nextDistance,
          myScore,
          oppScore,
          updatedNewState.clock.quarter,
          updatedNewState.clock.timeRemaining,
          promptOptions
        ) as 'punt' | 'field_goal' | 'go_for_it';
      } else {
        shouldShowPrompt = true;
        tacticalPrompt = {
          type: 'fourth_down',
          message: `4th Down Decision${isInFieldGoalRange ? ' (Field Goal Range)' : ''}`,
          options: promptOptions,
        };
      }
    }

    playCountRef.current += 1;

    setState((prev) => ({
      ...prev,
      gameState: updatedNewState,
      plays: [...prev.plays, event],
      lastPlayOutcome: outcome,
      homeTeamStats: newHomeStats,
      awayTeamStats: newAwayStats,
      isAwaitingDecision: shouldShowPrompt,
      tacticalPrompt,
      isPaused: shouldShowPrompt ? true : prev.isPaused,
      ...(aiResolvedDecision ? { pendingTacticalDecision: aiResolvedDecision } : {}),
    }));
  }, [executeBackendPlay]);

  /**
   * Schedule next play (recursive scheduling for async execution)
   */
  const scheduleNextPlay = useCallback(() => {
    const currentState = stateRef.current;

    // Don't schedule if game is paused, awaiting decision, or over
    if (
      currentState.isPaused ||
      currentState.isAwaitingDecision ||
      currentState.gameState?.phase === 'game_over'
    ) {
      return;
    }

    const delay = getPlayDelay(currentState.speed);

    if (delay > 0) {
      playIntervalRef.current = setTimeout(() => {
        executePlayAsync()
          .then(() => scheduleNextPlay())
          .catch((err) => console.error('[GamePlay] executePlayAsync:', err));
      }, delay) as unknown as NodeJS.Timeout;
    } else {
      // Instant mode - execute plays as fast as possible
      executePlayAsync()
        .then(() => scheduleNextPlay())
        .catch((err) => console.error('[GamePlay] executePlayAsync:', err));
    }
  }, [executePlayAsync, getPlayDelay]);

  /**
   * Start the game simulation (shows coin toss modal first)
   */
  const startGame = useCallback(() => {
    console.log('[GamePlay] startGame called - showing coin toss');
    setState((prev) => {
      // Allow starting game even if gameState is null (initial state before coin toss)
      // gameState will be created after coin toss is complete
      if (!prev.gameId || !prev.homeTeam || !prev.awayTeam) {
        console.error('[GamePlay] Cannot start game - missing team data:', {
          gameId: prev.gameId,
          homeTeam: prev.homeTeam?.name,
          awayTeam: prev.awayTeam?.name,
        });
        return prev;
      }

      // Show the coin toss modal
      return {
        ...prev,
        ceremonyPhase: 'coin_toss',
      };
    });
  }, []);

  /**
   * Proceed from coin toss to kickoff
   */
  const proceedToKickoff = useCallback(() => {
    console.log('[GamePlay] proceedToKickoff called');
    setState((prev) => {
      if (!prev.gameState || !prev.homeTeam || !prev.awayTeam || !prev.coinTossResult) {
        return prev;
      }

      // Generate kickoff result - NFL realistic simulation
      // Kickoff from 35-yard line, ball travels 55-75 yards
      const kickDistance = 55 + Math.floor(Math.random() * 20); // 55-75 yards

      // Ball caught at: 100 - 35 (kickoff) - kickDistance = 65 - kickDistance
      // For 55 yard kick: lands at 10 yard line
      // For 65 yard kick: lands at 0 yard line (end zone)
      // For 75 yard kick: lands at -10 (deep in end zone)
      const ballCaughtAt = 65 - kickDistance;

      // Touchback probability based on where ball lands
      let isTouchback = false;
      if (ballCaughtAt < -5) {
        isTouchback = Math.random() < 0.9; // 90% touchback on very deep kicks
      } else if (ballCaughtAt <= 0) {
        isTouchback = Math.random() < 0.65; // 65% touchback in end zone
      } else if (ballCaughtAt < 5) {
        isTouchback = Math.random() < 0.2; // 20% can still take touchback near goal line
      }

      // Return yards (15-40 yards on good returns, average ~22 in NFL)
      const returnYards = isTouchback ? 0 : 15 + Math.floor(Math.random() * 25); // 15-40 yard return

      // Starting position after return
      const catchPoint = Math.max(0, ballCaughtAt);
      const startingYardLine = isTouchback ? 25 : Math.min(50, catchPoint + returnYards);

      const kickoffResult: KickoffResult = {
        kickingTeamId: prev.coinTossResult.kickingTeamId,
        receivingTeamId: prev.coinTossResult.receivingTeamId,
        kickDistance,
        ballCaughtAt,
        returnYards,
        startingYardLine,
        isTouchback,
      };

      // Create kickoff event
      const kickingTeam =
        prev.coinTossResult.kickingTeamId === prev.homeTeam.id ? prev.homeTeam : prev.awayTeam;
      const receivingTeam =
        prev.coinTossResult.receivingTeamId === prev.homeTeam.id ? prev.homeTeam : prev.awayTeam;

      const kickoffEvent: SimulationEvent = {
        timestamp: Date.now(),
        gameId: prev.gameState.gameId,
        quarter: 1,
        time: '15:00',
        eventType: 'play',
        description: isTouchback
          ? `${kickingTeam.abbreviation} kicks off ${kickDistance} yards into the end zone. Touchback. ${receivingTeam.abbreviation} will start at the 25 yard line.`
          : `${kickingTeam.abbreviation} kicks off ${kickDistance} yards. ${receivingTeam.abbreviation} returns for ${returnYards} yards to the ${startingYardLine} yard line.`,
        details: {
          playType: 'kickoff',
          result: isTouchback ? 'touchback' : 'return',
          yardsGained: kickDistance,
          kickDistance,
          returnYards,
          startingYardLine,
          isTouchback,
          yardLine: 35,
        },
      };

      // Update game state with kickoff result
      const isReceivingHome = prev.coinTossResult.receivingTeamId === prev.homeTeam.id;

      // Initialize possessions for receiving team (first possession of the game)
      const updatedHomeStats = isReceivingHome
        ? { ...prev.homeTeamStats!, possessions: prev.homeTeamStats!.possessions + 1 }
        : prev.homeTeamStats;
      const updatedAwayStats = !isReceivingHome
        ? { ...prev.awayTeamStats!, possessions: prev.awayTeamStats!.possessions + 1 }
        : prev.awayTeamStats;

      const updatedGameState: SimulationGameState = {
        ...prev.gameState,
        isKickoff: false,
        possession: {
          teamId: prev.coinTossResult.receivingTeamId,
          isHome: isReceivingHome,
          driveNumber: 1,
          drivePlays: 0,
          driveYards: 0,
          driveStartTime: 900,
          driveStartYardLine: startingYardLine,
        },
        downAndDistance: {
          down: 1,
          distance: 10,
          lineOfScrimmage: startingYardLine,
          firstDownMarker: Math.min(100, startingYardLine + 10),
        },
        clock: {
          ...prev.gameState.clock,
          timeRemaining: 890, // 10 seconds elapsed for kickoff
        },
      };

      return {
        ...prev,
        ceremonyPhase: 'kickoff_result',
        kickoffResult,
        gameState: updatedGameState,
        plays: [kickoffEvent],
        homeTeamStats: updatedHomeStats,
        awayTeamStats: updatedAwayStats,
      };
    });
  }, []);

  /**
   * Proceed from kickoff result to game play
   */
  const proceedToGamePlay = useCallback(() => {
    console.log('[GamePlay] proceedToGamePlay called - starting actual game');
    setState((prev) => {
      if (!prev.gameState) {
        return prev;
      }

      // Note: Background simulation was already started in initializeGame
      // No need to start it again here - polling will resume it after kickoff

      // Start polling for live status updates with enhanced data
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
      liveStatusIntervalRef.current = setInterval(() => {
        // Stop polling if game is no longer active
        const current = stateRef.current;

        // Multiple checks to ensure polling stops
        if (
          !current.isPlaying ||
          current.gameState?.phase === 'game_over' ||
          !current.gameState ||
          current.ceremonyPhase !== 'none'
        ) {
          if (liveStatusIntervalRef.current) {
            console.log('[GamePlay] Polling check: stopping polling', {
              isPlaying: current.isPlaying,
              phase: current.gameState?.phase,
              hasGameState: !!current.gameState,
              ceremonyPhase: current.ceremonyPhase,
            });
            clearInterval(liveStatusIntervalRef.current);
            liveStatusIntervalRef.current = null;
          }
          return;
        }

        if (prev.currentWeek > 0) {
          fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/live-status-enhanced`)
            .then((res) => res.json())
            .then((data) => {
              if (data.success && data.data) {
                setState((current) => ({
                  ...current,
                  backgroundGames: current.backgroundGames.map((game) => {
                    const updated = data.data.find((g: { id: string }) => g.id === game.id);
                    if (updated) {
                      const newHomeScore = updated.homeScore || 0;
                      const newAwayScore = updated.awayScore || 0;

                      // Detect who scored (if score changed)
                      let lastScoringTeam: 'home' | 'away' | undefined;
                      if (newHomeScore > game.homeScore) {
                        lastScoringTeam = 'home';
                      } else if (newAwayScore > game.awayScore) {
                        lastScoringTeam = 'away';
                      }

                      // Use lastScoringTeam from enhanced data if available
                      const scoringTeam = updated.lastScoringTeam || lastScoringTeam;

                      const timeRemainingSec = updated.timeRemaining
                        ? parseInt(updated.timeRemaining.split(':')[0], 10) * 60 +
                          parseInt(updated.timeRemaining.split(':')[1] ?? '0', 10)
                        : 0;
                      return {
                        ...game,
                        homeScore: newHomeScore,
                        awayScore: newAwayScore,
                        status: updated.status,
                        quarter: updated.quarter,
                        timeRemaining: timeRemainingSec,
                        ...(updated.status === 'in_progress' && scoringTeam !== undefined
                          ? { lastScoringTeam: scoringTeam }
                          : {}),
                      };
                    }
                    return game;
                  }),
                }));
              }
            })
            .catch((err) => {
              console.error('[GamePlay] Failed to fetch live status:', err);
            });
        }
      }, 5000); // Poll every 5 seconds for real-time updates

      return {
        ...prev,
        ceremonyPhase: 'none',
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

    // Start the async play execution loop
    scheduleNextPlay();
  }, [scheduleNextPlay]);

  /**
   * Pause the game
   */
  const pauseGame = useCallback(() => {
    // Clear the timeout (not interval, since we use setTimeout now)
    if (playIntervalRef.current) {
      clearTimeout(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    setState((prev) => {
      // Pause background simulations when user pauses their game
      if (prev.currentWeek) {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/pause-background-simulation`, {
          method: 'POST',
        }).catch((error) => {
          console.error('[GamePlay] Error pausing background simulations:', error);
        });
      }
      return { ...prev, isPaused: true };
    });
  }, []);

  /**
   * Resume the game
   */
  const resumeGame = useCallback(() => {
    setState((prev) => {
      // Resume background simulations when user resumes their game
      if (prev.currentWeek) {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
        fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/resume-background-simulation`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ simulationSpeed: 'normal' }),
        }).catch((error) => {
          console.error('[GamePlay] Error resuming background simulations:', error);
        });
      }

      const newState = {
        ...prev,
        isPaused: false,
        isAwaitingDecision: false,
        tacticalPrompt: null,
      };

      // Update stateRef immediately so scheduleNextPlay can read the updated state
      stateRef.current = newState;

      return newState;
    });

    // Resume the async play execution loop
    // Use setTimeout to ensure stateRef has been updated
    setTimeout(() => scheduleNextPlay(), 0);
  }, [scheduleNextPlay]);

  /**
   * Play next play manually
   */
  const playNextPlay = useCallback(() => {
    executePlayAsync().catch((err) => console.error('[GamePlay] playNextPlay:', err));
  }, [executePlayAsync]);

  /**
   * Set simulation speed
   */
  const setSimulationSpeed = useCallback(
    (speed: SimulationSpeed) => {
      setState((prev) => {
        return { ...prev, speed };
      });

      // Restart the play loop with new speed (it will pick up the new speed from stateRef)
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }
      scheduleNextPlay();
    },
    [scheduleNextPlay]
  );

  /**
   * Submit tactical decision
   */
  const submitDecision = useCallback(
    (optionId: string) => {
      console.log('[GamePlay] Decision submitted:', optionId);

      // Handle auto-decision: AI chooses the best option
      const finalOptionId = optionId;
      if (optionId === 'auto') {
        let computedOptionId: string | null = null;

        setState((prev) => {
          if (!prev.gameState || !prev.tacticalPrompt) return prev;

          const gameState = prev.gameState;
          const isPossessionHome = gameState.possession?.isHome ?? true;
          const yardLine = gameState.downAndDistance?.lineOfScrimmage ?? 25;
          const distance = gameState.downAndDistance?.distance ?? 10;
          const myScore = isPossessionHome ? gameState.score.home : gameState.score.away;
          const oppScore = isPossessionHome ? gameState.score.away : gameState.score.home;

          // Use smart AI decision logic
          computedOptionId = makeAiTacticalDecision(
            isPossessionHome,
            yardLine,
            distance,
            myScore,
            oppScore,
            gameState.clock.quarter,
            gameState.clock.timeRemaining,
            prev.tacticalPrompt.options
          );

          return prev;
        });

        // Only re-call if there was actually a pending decision to resolve — otherwise
        // this would re-enter with optionId still 'auto' and loop forever.
        if (computedOptionId) {
          setTimeout(() => submitDecision(computedOptionId as string), 100);
        } else {
          console.warn('[GamePlay] submitDecision("auto") called with no pending decision');
        }
        return;
      }

      // Store the decision and let executePlayAsync handle it via backend
      const tacticalDecision =
        finalOptionId === 'field_goal' || finalOptionId === 'punt' || finalOptionId === 'go_for_it'
          ? (finalOptionId as 'punt' | 'field_goal' | 'go_for_it')
          : undefined;

      if (tacticalDecision) {
        setState((prev) => {
          const newState = {
            ...prev,
            pendingTacticalDecision: tacticalDecision,
            isAwaitingDecision: false,
            tacticalPrompt: null,
            isPaused: false,
          };

          // Update stateRef immediately so scheduleNextPlay can read the updated state
          stateRef.current = newState;

          // Resume game execution - executePlayAsync will pick up the pending decision
          // Use setTimeout to ensure stateRef is updated before scheduling
          setTimeout(() => scheduleNextPlay(), 0);

          return newState;
        });
      } else {
        // Just resume without tactical decision
        setState((prev) => {
          const newState = {
            ...prev,
            isAwaitingDecision: false,
            tacticalPrompt: null,
            isPaused: false,
          };

          // Update stateRef immediately so scheduleNextPlay can read the updated state
          stateRef.current = newState;

          // Use setTimeout to ensure stateRef is updated before scheduling
          setTimeout(() => scheduleNextPlay(), 0);

          return newState;
        });
      }
    },
    [scheduleNextPlay]
  );

  /**
   * Reset game state
   */
  const resetGame = useCallback(() => {
    if (playIntervalRef.current) {
      clearTimeout(playIntervalRef.current);
      playIntervalRef.current = null;
    }
    if (liveStatusIntervalRef.current) {
      clearInterval(liveStatusIntervalRef.current);
      liveStatusIntervalRef.current = null;
    }
    playCountRef.current = 0;
    backgroundGamesResumedRef.current = false;
    setState(initialState);
  }, []);

  /**
   * Simulate entire game instantly
   */
  const simulateInstantly = useCallback(async () => {
    setState((prev) => {
      // Don't simulate if game hasn't started yet (still in ceremony)
      if (prev.ceremonyPhase !== 'none') {
        console.log(
          '[GamePlay] Cannot simulate instantly - still in ceremony phase:',
          prev.ceremonyPhase
        );
        return prev;
      }

      // Don't simulate if game is already over
      if (prev.gameState?.phase === 'game_over') {
        console.log('[GamePlay] Cannot simulate instantly - game is already over');
        return prev;
      }

      return { ...prev, isLoading: true, isSimulatingInstantly: true };
    });

    // Small delay to allow UI to update
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Simulate all plays at once
    for (let i = 0; i < 120; i++) {
      executePlay();

      // Check if game is over
      setState((prev) => {
        if (prev.gameState?.phase === 'game_over') {
          return prev;
        }
        return prev;
      });
    }

    setState((prev) => ({
      ...prev,
      isLoading: false,
      isSimulatingInstantly: false,
      isPlaying: false,
      gameState: prev.gameState
        ? {
            ...prev.gameState,
            phase: 'game_over' as GamePhase,
          }
        : null,
    }));
  }, [executePlay]);

  /**
   * Toggle AI decision maker on/off
   */
  const toggleAiDecisionMaker = useCallback(() => {
    setState((prev) => {
      const newValue = !prev.aiDecisionMaker;
      console.log('[GamePlay] Toggling AI decision maker:', newValue);

      // If turning on AI and there's a pending decision, auto-decide it using smart logic
      if (newValue && prev.isAwaitingDecision && prev.tacticalPrompt && prev.gameState) {
        console.log('[GamePlay] AI Decision Maker: Auto-deciding pending prompt');

        // Use smart AI decision logic instead of random selection
        const isPossessionHome = prev.gameState.possession?.isHome ?? true;
        const yardLine = prev.gameState.downAndDistance?.lineOfScrimmage ?? 25;
        const distance = prev.gameState.downAndDistance?.distance ?? 10;
        const myScore = isPossessionHome ? prev.gameState.score.home : prev.gameState.score.away;
        const oppScore = isPossessionHome ? prev.gameState.score.away : prev.gameState.score.home;

        const chosenOption = makeAiTacticalDecision(
          isPossessionHome,
          yardLine,
          distance,
          myScore,
          oppScore,
          prev.gameState.clock.quarter,
          prev.gameState.clock.timeRemaining,
          prev.tacticalPrompt.options
        );

        // Small delay to make it feel natural
        setTimeout(() => {
          submitDecision(chosenOption);
        }, 500);

        return { ...prev, aiDecisionMaker: newValue };
      }

      // If turning on AI while the game is paused for any other reason (manual pause,
      // pause modal dismissed, etc.), resume the play loop so AI mode actually starts
      // advancing the game instead of sitting idle behind a stale "Resume" button.
      if (newValue && prev.isPaused && prev.isPlaying) {
        console.log('[GamePlay] AI Decision Maker: Resuming paused game loop');

        if (prev.currentWeek) {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
          fetch(`${apiUrl}/schedule/week/${prev.currentWeek}/resume-background-simulation`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ simulationSpeed: 'normal' }),
          }).catch((error) => {
            console.error('[GamePlay] Error resuming background simulations:', error);
          });
        }

        const newState = { ...prev, aiDecisionMaker: newValue, isPaused: false };
        stateRef.current = newState;
        setTimeout(() => scheduleNextPlay(), 0);
        return newState;
      }

      return {
        ...prev,
        aiDecisionMaker: newValue,
      };
    });
  }, [submitDecision, scheduleNextPlay]);

  /**
   * Auto-decide tactical prompts when AI decision maker is active
   */
  useEffect(() => {
    // Don't make decisions if game is over or time has expired
    if (
      state.gameState?.phase === 'game_over' ||
      (state.gameState?.clock?.quarter === 4 && state.gameState?.clock?.timeRemaining <= 0)
    ) {
      return;
    }

    if (
      state.aiDecisionMaker &&
      state.isAwaitingDecision &&
      state.tacticalPrompt &&
      state.gameState
    ) {
      console.log('[GamePlay] AI Decision Maker: Auto-deciding prompt');

      let chosenOption: string;
      try {
        // Use smart AI decision logic instead of random selection
        const isPossessionHome = state.gameState.possession?.isHome ?? true;
        const yardLine = state.gameState.downAndDistance?.lineOfScrimmage ?? 25;
        const distance = state.gameState.downAndDistance?.distance ?? 10;
        const myScore = isPossessionHome ? state.gameState.score.home : state.gameState.score.away;
        const oppScore = isPossessionHome ? state.gameState.score.away : state.gameState.score.home;

        chosenOption = makeAiTacticalDecision(
          isPossessionHome,
          yardLine,
          distance,
          myScore,
          oppScore,
          state.gameState.clock.quarter,
          state.gameState.clock.timeRemaining,
          state.tacticalPrompt.options
        );
      } catch (error) {
        // Never let a broken AI decision permanently strand the game paused.
        console.error('[GamePlay] AI Decision Maker failed, falling back to first option:', error);
        chosenOption = state.tacticalPrompt.options[0]?.id ?? '';
      }

      // Small delay to make it feel natural
      const timer = setTimeout(() => {
        if (chosenOption) submitDecision(chosenOption);
      }, 500);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [
    state.aiDecisionMaker,
    state.isAwaitingDecision,
    state.tacticalPrompt,
    state.gameState,
    submitDecision,
  ]);

  // Pause/resume background games when waiting for decision
  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    const currentWeek = state.currentWeek;

    if (!currentWeek) return;

    // Stop polling if game is over
    if (state.gameState?.phase === 'game_over') {
      if (liveStatusIntervalRef.current) {
        console.log('[GamePlay] Stopping live status polling - game over');
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
      }
      return;
    }

    // Only pause background games if USER is making the decision (AI is OFF)
    if (state.isAwaitingDecision && !state.aiDecisionMaker) {
      // Pause background games when waiting for USER decision
      fetch(`${apiUrl}/schedule/week/${currentWeek}/pause-background-simulation`, {
        method: 'POST',
      }).catch((error) => {
        console.error('[GamePlay] Error pausing background simulations:', error);
      });
    } else if (state.isPlaying && !state.isPaused && !state.isAwaitingDecision) {
      // Resume background games when decision is made and game is playing
      fetch(`${apiUrl}/schedule/week/${currentWeek}/resume-background-simulation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ simulationSpeed: 'normal' }),
      }).catch((error) => {
        console.error('[GamePlay] Error resuming background simulations:', error);
      });
    }
  }, [state.isAwaitingDecision, state.isPlaying, state.isPaused, state.currentWeek]);

  // Stop polling immediately when game is over or not playing
  useEffect(() => {
    // Stop polling if game is over or not playing
    if (!state.isPlaying || state.gameState?.phase === 'game_over') {
      if (liveStatusIntervalRef.current) {
        console.log('[GamePlay] Stopping polling - game over or not playing');
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
      }
      return;
    }
  }, [state.isPlaying, state.gameState?.phase]);

  // Cleanup: Clear intervals when component unmounts (user navigates away)
  useEffect(() => {
    return () => {
      console.log('[GamePlay] Cleaning up intervals on unmount');
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }
      if (liveStatusIntervalRef.current) {
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
      }
    };
  }, []);

  const value: GamePlayContextValue = {
    ...state,
    initializeGame,
    handleCoinTossChoices,
    startGame,
    proceedToKickoff,
    proceedToGamePlay,
    pauseGame,
    resumeGame,
    playNextPlay,
    setSimulationSpeed,
    submitDecision,
    resetGame,
    simulateInstantly,
    toggleAiDecisionMaker,
  };

  // CRITICAL: Cleanup polling when component unmounts
  useEffect(() => {
    return () => {
      console.log('[GamePlayProvider] Component unmounting - cleaning up ALL intervals');
      if (playIntervalRef.current) {
        clearTimeout(playIntervalRef.current);
        playIntervalRef.current = null;
      }
      if (liveStatusIntervalRef.current) {
        clearInterval(liveStatusIntervalRef.current);
        liveStatusIntervalRef.current = null;
        console.log('[GamePlayProvider] Polling interval cleared');
      }
    };
  }, []);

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
