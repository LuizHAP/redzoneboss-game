import type { BackgroundGameWorker, PlayResult, TeamGameStats } from './types';

/** Play types that produce passing yardage */
const PASS_PLAY_TYPES = new Set(['pass', 'screen', 'play_action']);

/** Play types that produce rushing yardage */
const RUN_PLAY_TYPES = new Set(['run', 'draw', 'qb_sneak']);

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

  // A foul that cost yards was on the offense; one that gained yards, on the defense.
  if (playResult.result === 'penalty') {
    const penalizedIsHome = playResult.yards < 0 ? isHomePossession : !isHomePossession;
    const penalized = penalizedIsHome ? worker.homeStats : worker.awayStats;
    penalized.penalties++;
    penalized.penaltyYards += Math.abs(playResult.yards);
    return;
  }

  const isRun = RUN_PLAY_TYPES.has(playType);
  const isPass = PASS_PLAY_TYPES.has(playType);

  if (isRun || isPass) {
    stats.totalYards += playResult.yards;

    if (isRun) {
      stats.rushingYards += playResult.yards;
    } else {
      stats.passingYards += playResult.yards;
    }

    // A catch knocked loose keeps its yards, but the defense has the ball
    const gained = playResult.result !== 'fumble' && playResult.yards >= worker.distance;
    if (gained) {
      stats.firstDowns++;
    }

    if (worker.down === 3) {
      stats.thirdDownAttempts++;
      if (gained) {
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
