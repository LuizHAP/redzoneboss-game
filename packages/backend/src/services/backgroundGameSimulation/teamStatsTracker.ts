import type { BackgroundGameWorker, PlayResult, TeamGameStats } from './types';

export function createTeamStats(): TeamGameStats {
  return {
    totalYards: 0,
    passingYards: 0,
    rushingYards: 0,
    fieldGoalsMade: 0,
    fieldGoalsAttempted: 0,
    turnovers: 0,
    firstDowns: 0,
    thirdDownConversions: 0,
    thirdDownAttempts: 0,
    penalties: 0,
    penaltyYards: 0,
    timeOfPossessionSeconds: 0,
    possessions: 0,
  };
}

export function trackTeamStats(
  worker: BackgroundGameWorker,
  playType: string,
  playResult: PlayResult
): void {
  const isHomePossession = worker.possession === 'home';
  const stats = isHomePossession ? worker.homeStats : worker.awayStats;

  if (playType === 'run' || playType === 'pass') {
    stats.totalYards += playResult.yards;

    if (playType === 'run') {
      stats.rushingYards += playResult.yards;
    } else {
      stats.passingYards += playResult.yards;
    }

    if (playResult.yards >= worker.distance) {
      stats.firstDowns++;
    }

    if (worker.down === 3) {
      stats.thirdDownAttempts++;
      if (playResult.yards >= worker.distance) {
        stats.thirdDownConversions++;
      }
    }
  }

  // Track field goals
  if (playType === 'field_goal') {
    stats.fieldGoalsAttempted++;
    if (playResult.result === 'field_goal') {
      stats.fieldGoalsMade++;
    }
  }

  if (
    playResult.result === 'turnover' ||
    playResult.result === 'interception' ||
    playResult.result === 'fumble'
  ) {
    stats.turnovers++;
  }

  stats.timeOfPossessionSeconds += playResult.timeElapsed;
}

/**
 * Records a new possession for a team
 * Should be called when a team gains possession of the ball
 */
export function recordPossession(worker: BackgroundGameWorker, teamId: string): void {
  const stats = teamId === worker.homeTeamId ? worker.homeStats : worker.awayStats;
  stats.possessions++;
}
