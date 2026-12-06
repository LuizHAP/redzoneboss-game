import type { Timeouts } from '@endzone/engine/playGenerator/playCalling/playCalling';
import { leftClockRunning, timeoutAfterPlay } from '@endzone/engine/timeouts/timeouts';
import { TIMEOUTS } from '@endzone/shared/constants/nfl.constants';

import type { BackgroundGameWorker, PlayResult } from './types';
import { levelInForce } from '../teamAggressiveness/levelInForce';
import { runningClockSeconds } from '../teamAggressiveness/runningClockSeconds';

type Team = 'home' | 'away';

const otherTeam = (team: Team): Team => (team === 'home' ? 'away' : 'home');

export function timeoutsLeft(worker: BackgroundGameWorker, team: Team): number {
  return (team === 'home' ? worker.homeTimeouts : worker.awayTimeouts) ?? TIMEOUTS.PER_HALF;
}

/** The timeouts the team with the ball and the defense have left. */
export function possessionTimeouts(worker: BackgroundGameWorker): Timeouts {
  return {
    offense: timeoutsLeft(worker, worker.possession),
    defense: timeoutsLeft(worker, otherTeam(worker.possession)),
  };
}

export function resetTimeouts(worker: BackgroundGameWorker, timeouts: number): void {
  worker.homeTimeouts = timeouts;
  worker.awayTimeouts = timeouts;
}

/**
 * Lets either team call a timeout after the play the worker just resolved, as instant games do,
 * and takes only the play's own seconds off the clock when the timeout stops it.
 */
export function callTimeoutAfterPlay(worker: BackgroundGameWorker, playResult: PlayResult): void {
  const outcome = playResult.sharedOutcome;
  if (!outcome) return;
  const offense = worker.possession;
  const lead =
    offense === 'home' ? worker.homeScore - worker.awayScore : worker.awayScore - worker.homeScore;
  const { offense: offenseTimeouts, defense: defenseTimeouts } = possessionTimeouts(worker);
  const timeout = timeoutAfterPlay(
    worker.rng,
    {
      quarter: worker.quarter,
      timeRemaining: worker.timeRemaining,
      offenseLead: lead,
      offenseTimeouts,
      defenseTimeouts,
      lineOfScrimmage: worker.yardLine,
    },
    outcome
  );
  // A failed 4th down hands the ball over, which stops the clock
  worker.clockRunning =
    timeout === null && leftClockRunning(outcome) && (worker.down < 4 || outcome.isFirstDown);
  if (!timeout) {
    if (worker.clockRunning && worker.aggressivenessOff !== true) {
      const level = levelInForce(worker, offense);
      playResult.timeElapsed = runningClockSeconds(
        level,
        playResult.timeElapsed,
        worker.timeRemaining
      );
      outcome.timeElapsed = playResult.timeElapsed;
    }
    return;
  }

  const caller = timeout.caller === 'offense' ? offense : otherTeam(offense);
  if (caller === 'home') worker.homeTimeouts = timeoutsLeft(worker, 'home') - 1;
  else worker.awayTimeouts = timeoutsLeft(worker, 'away') - 1;
  if (timeout.secondsUsed !== null) {
    playResult.timeElapsed = timeout.secondsUsed;
    outcome.timeElapsed = timeout.secondsUsed;
  }
}
