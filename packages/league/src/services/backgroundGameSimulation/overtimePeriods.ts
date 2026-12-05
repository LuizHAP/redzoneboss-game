import { OVERTIME, TIMEOUTS } from '@endzone/shared/constants/nfl.constants';

import { regulationQuartersOf } from './regulationQuarters';
import type { BackgroundGameWorker } from './types';
import { creditQuarterPoints } from './workerQuarterScores';
import { resetTimeouts } from './workerTimeouts';

type OvertimeClock = Pick<
  BackgroundGameWorker,
  | 'homeScore'
  | 'awayScore'
  | 'isOvertime'
  | 'isPostseason'
  | 'overtimeNumber'
  | 'overtimeState'
  | 'regulationQuarters'
>;

type OvertimePossession = Pick<
  BackgroundGameWorker,
  | 'isOvertime'
  | 'overtimeState'
  | 'possession'
  | 'homeTeamHasPossessedInOT'
  | 'awayTeamHasPossessedInOT'
>;

// Once both teams have finished an overtime possession, a lead wins the game.
export function overtimeDecided(worker: OvertimeClock): boolean {
  if (!worker.isOvertime || worker.homeScore === worker.awayScore) return false;
  const state = worker.overtimeState;
  return !state || (state.homePossessionComplete && state.awayPossessionComplete);
}

// After a play, a game still going whose clock ran out on its last period, or whose overtime
// has a winner, either ends or plays another period.
export function endsGameOrPeriod(
  worker: OvertimeClock & Pick<BackgroundGameWorker, 'isCompleted' | 'quarter' | 'timeRemaining'>
): boolean {
  if (worker.isCompleted) return false;
  return (
    overtimeDecided(worker) ||
    (worker.quarter >= regulationQuartersOf(worker) && worker.timeRemaining <= 0)
  );
}

// A tied game goes to overtime; a regular-season game still tied after it is a tie, a playoff
// game plays another period while it is tied or a team is still owed its possession.
export function playsAnotherOvertime(worker: OvertimeClock): boolean {
  if (!worker.isOvertime) {
    return worker.homeScore === worker.awayScore && regulationQuartersOf(worker) === 4;
  }
  if (!worker.isPostseason || worker.overtimeNumber >= OVERTIME.POSTSEASON_MAX_PERIODS) {
    return false;
  }
  return !overtimeDecided(worker);
}

// The ball changed hands in overtime: the drive that ended counts as that team's possession.
export function trackOvertimePossession(worker: OvertimePossession): void {
  const state = worker.overtimeState;
  if (!worker.isOvertime || !state || state.possession === worker.possession) return;
  state.firstPossessionComplete = true;
  if (state.possession === 'home') state.homePossessionComplete = true;
  if (state.possession === 'away') state.awayPossessionComplete = true;
  state.possession = worker.possession;
  if (worker.possession === 'home') {
    state.homeHasPossessed = true;
    worker.homeTeamHasPossessedInOT = true;
  } else {
    state.awayHasPossessed = true;
    worker.awayTeamHasPossessedInOT = true;
  }
}

function endOvertimeDrive(worker: OvertimeClock): void {
  const state = worker.overtimeState;
  if (!worker.isOvertime || !state) return;
  state.firstPossessionComplete = true;
  if (state.possession === 'home') state.homePossessionComplete = true;
  if (state.possession === 'away') state.awayPossessionComplete = true;
}

// A score in overtime ends the drive it came on, and the game when it is a safety against the
// opening drive, a touchdown on it outside the playoffs, or a lead once both teams have had their
// possession.
export function scoreEndsOvertime(
  worker: OvertimeClock & OvertimePossession,
  scoringType: 'touchdown' | 'field_goal' | 'safety',
  scoringTeam: 'home' | 'away'
): boolean {
  const state = worker.overtimeState;
  if (!worker.isOvertime || !state) return false;
  // A takeaway returned for the score gave the scorer the ball first.
  trackOvertimePossession(worker);

  const openingTouchdownWins = scoringType === 'touchdown' && !worker.isPostseason;
  if (!state.firstPossessionComplete && (scoringType === 'safety' || openingTouchdownWins)) {
    state.isOver = true;
    state.winner = scoringTeam;
    return true;
  }

  endOvertimeDrive(worker);
  // A touchdown that leaves its team behind still has its try to come: the game is judged after.
  const scorerTrails =
    scoringTeam === 'home'
      ? worker.homeScore < worker.awayScore
      : worker.awayScore < worker.homeScore;
  if (scoringType === 'touchdown' && scorerTrails) return false;
  if (!overtimeDecided(worker)) return false;
  state.isOver = true;
  state.winner = worker.homeScore > worker.awayScore ? 'home' : 'away';
  return true;
}

// A playoff overtime score as an odd period runs out still kicks off, since the next period
// plays on from there; the end of an even period opens a new half, which kicks off on its own.
export function kicksOffAsPeriodEnds(
  worker: Pick<BackgroundGameWorker, 'isOvertime' | 'isPostseason' | 'overtimeNumber'>
): boolean {
  return worker.isOvertime && worker.isPostseason && worker.overtimeNumber % 2 === 1;
}

// The length and timeouts of the overtime period about to start.
export function overtimePeriod(worker: Pick<BackgroundGameWorker, 'isPostseason'>, period: number) {
  if (!worker.isPostseason) return { minutes: OVERTIME.PERIOD_LENGTH, timeouts: TIMEOUTS.OVERTIME };
  // A playoff overtime gives each team three timeouts for every two periods.
  return {
    minutes: OVERTIME.POSTSEASON_PERIOD_LENGTH,
    timeouts: period % 2 === 1 ? TIMEOUTS.POSTSEASON_OVERTIME : null,
  };
}

// A later playoff period plays on from where the last one stopped, with no coin toss: the same
// drive, and the possession a team is still owed.
export function continueOvertime(worker: BackgroundGameWorker): void {
  worker.overtimeNumber++;
  creditQuarterPoints(worker);
  worker.quarter = 4 + worker.overtimeNumber;
  const { minutes, timeouts } = overtimePeriod(worker, worker.overtimeNumber);
  worker.timeRemaining = minutes * 60;
  if (timeouts !== null) resetTimeouts(worker, timeouts);
  if (worker.overtimeState) worker.overtimeState.period = worker.overtimeNumber;
}
