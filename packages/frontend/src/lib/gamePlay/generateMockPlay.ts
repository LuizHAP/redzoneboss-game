/**
 * Generate a mock play event for simulation.
 *
 * Ported VERBATIM from `lib/gamePlay.tsx` (only import paths changed). This is
 * the fallback play generator used when the backend play endpoint fails, and
 * the sole generator used by the "simulate instantly" path. Behavior must stay
 * identical during the context cutover.
 */

import type {
  SimulationGameState,
  SimulationEvent,
  PlayOutcome,
} from '@endzone/shared/types/simulation';

import { formatTime } from './formatTime';
import { getOrdinalSuffix } from './getOrdinalSuffix';
import type { TeamInfo } from './types';

export function generateMockPlay(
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
