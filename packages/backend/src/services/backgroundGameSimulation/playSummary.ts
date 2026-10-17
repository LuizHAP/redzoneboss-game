import { isStripSack } from '@endzone/engine/playGenerator/fumbles/fumbles';
import { SCORING } from '@endzone/shared/constants/scoring.constants';
import {
  highlightOf,
  type HighlightCandidate,
  type PlayHighlight,
} from '@endzone/shared/utils/playHighlight';

import type { BackgroundGameWorker, PlayResult } from './types';

type Side = 'home' | 'away';

const SCRIMMAGE = new Set(['run', 'pass', 'screen', 'draw', 'play_action', 'qb_sneak']);
const FIELD_GOAL_SNAP_YARDS = 17;

/** What a play did, read with the situation before the snap. */
export interface PlaySummary {
  isFirstDown: boolean;
  isTurnover: boolean;
  /** A sack, a strip-sack included: no pass attempt */
  isSack: boolean;
  /** Points the play itself scored, for `scoringTeam`: a safety's 2 included */
  points: number;
  /** The offense was stopped in its own end zone */
  safety: boolean;
  scoringTeam?: Side;
  highlight: PlayHighlight | null;
}

const otherSide = (side: Side): Side => (side === 'home' ? 'away' : 'home');

function leadOf(worker: BackgroundGameWorker, side: Side): number {
  return side === 'home'
    ? worker.homeScore - worker.awayScore
    : worker.awayScore - worker.homeScore;
}

function situation(worker: BackgroundGameWorker, playType: string, yardsGained: number) {
  return {
    playType,
    yardsGained,
    down: worker.down,
    distance: worker.distance,
    quarter: worker.quarter,
    secondsLeft: worker.timeRemaining,
    offenseLead: leadOf(worker, worker.possession),
  };
}

const NOTHING: Omit<HighlightCandidate, keyof ReturnType<typeof situation>> = {
  touchdown: null,
  safety: false,
  turnover: null,
  sack: false,
  firstDown: false,
  fieldGoal: null,
  twoPointGood: false,
};

/**
 * Summarizes the play the worker just ran, before the play changes its state. A takeaway
 * returned for a score counts for the defense, a punt returned for one for the receiving team.
 */
export function summarizePlay(
  worker: BackgroundGameWorker,
  playType: string,
  playResult: PlayResult
): PlaySummary {
  const outcome = playResult.sharedOutcome;
  const offense = worker.possession;
  const scrimmage = SCRIMMAGE.has(playType);
  const returned =
    playResult.result === 'return_touchdown' ||
    (outcome?.scoringTeamId !== undefined && outcome.scoringTeamId !== outcome.offenseTeamId);
  const scored =
    returned || outcome?.scoringType === 'touchdown' || playResult.result === 'touchdown';
  const touchdown = scored ? (returned ? 'defense' : 'offense') : null;
  const turnover =
    playResult.result === 'interception'
      ? 'interception'
      : playResult.result === 'fumble'
        ? outcome !== undefined && isStripSack(outcome)
          ? 'strip_sack'
          : 'fumble'
        : null;
  const isFirstDown =
    touchdown === null &&
    turnover === null &&
    (outcome?.isFirstDown ?? (scrimmage && playResult.yards >= worker.distance));
  const turnedOverOnDowns =
    scrimmage &&
    worker.down === 4 &&
    !isFirstDown &&
    touchdown === null &&
    turnover === null &&
    playResult.result !== 'penalty';
  const isSack = playResult.result === 'sack' || turnover === 'strip_sack';
  const safety =
    scrimmage && touchdown === null && turnover === null && worker.yardLine + playResult.yards <= 0;
  const fieldGoal =
    playType === 'field_goal'
      ? {
          made: playResult.result === 'field_goal',
          distance: 100 - worker.yardLine + FIELD_GOAL_SNAP_YARDS,
        }
      : null;

  const highlight =
    playResult.result === 'penalty'
      ? null
      : highlightOf({
          ...situation(worker, playType, playResult.yards),
          ...NOTHING,
          touchdown,
          safety,
          turnover: turnover ?? (turnedOverOnDowns ? 'downs' : null),
          sack: isSack,
          firstDown: isFirstDown,
          fieldGoal,
        });
  const scoringTeam =
    touchdown === 'offense' || fieldGoal?.made === true
      ? offense
      : touchdown === 'defense' || safety
        ? otherSide(offense)
        : undefined;

  const points =
    touchdown !== null
      ? SCORING.TOUCHDOWN
      : fieldGoal?.made === true
        ? SCORING.FIELD_GOAL
        : safety
          ? SCORING.SAFETY
          : 0;

  return {
    isFirstDown,
    isTurnover: turnover !== null || turnedOverOnDowns,
    isSack,
    points,
    safety,
    ...(scoringTeam !== undefined ? { scoringTeam } : {}),
    highlight,
  };
}

/** The highlight of a kickoff run back for a score or a good two-point try, if either. */
export function followUpHighlight(
  worker: BackgroundGameWorker,
  playType: 'kickoff' | 'two_point',
  scored: boolean
): PlayHighlight | null {
  if (!scored) return null;
  return highlightOf({
    ...situation(worker, playType, 0),
    ...NOTHING,
    touchdown: playType === 'kickoff' ? 'defense' : null,
    twoPointGood: playType === 'two_point',
  });
}

/** The team a highlight belongs to: the scorer, the defense on a takeaway, else the offense. */
export function highlightTeam(worker: BackgroundGameWorker, summary: PlaySummary): Side {
  if (summary.scoringTeam !== undefined) return summary.scoringTeam;
  return summary.isTurnover ? otherSide(worker.possession) : worker.possession;
}

/** Keeps a game's latest highlight for the week's scoreboard. */
export function rememberHighlight(
  worker: BackgroundGameWorker,
  highlight: PlayHighlight | null,
  team: Side,
  time: string
): void {
  if (highlight === null) return;
  worker.lastHighlight = { ...highlight, team, quarter: worker.quarter, time };
}
