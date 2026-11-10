import type { JobFactorCode, JobMeter, JobTrust } from '@endzone/shared/types/job';

import type { GameTrustChange, GameTrustInput, TrustFactor } from './types';
import { clampTrust, jobScore } from '../jobStatus/jobStatus';
import { TRUST_MODEL as M } from '../jobThresholds/jobThresholds';

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function resultOf(input: GameTrustInput): 1 | 0.5 | 0 {
  if (input.pointsFor > input.pointsAgainst) return 1;
  return input.pointsFor === input.pointsAgainst ? 0.5 : 0;
}

// A win never lowers a value and a loss never raises one, whatever the other terms say.
function bySign(value: number, result: 1 | 0.5 | 0): number {
  const rounded = Math.round(value);
  if (result === 1) return Math.max(0, rounded);
  if (result === 0) return Math.min(0, rounded);
  return clamp(rounded, -M.TIE_LIMIT, M.TIE_LIMIT);
}

export function winChance(input: GameTrustInput): number {
  const edge = (input.opponentRank - input.ownRank) * M.RANK_EDGE_PER_PLACE;
  return clamp(0.5 + edge + (input.home ? M.HOME_EDGE : 0), M.MIN_WIN_CHANCE, M.MAX_WIN_CHANCE);
}

function streakAfter(before: number, result: 1 | 0.5 | 0): number {
  if (result === 1) return Math.max(before, 0) + 1;
  if (result === 0) return Math.min(before, 0) - 1;
  return 0;
}

function factorsOf(
  input: GameTrustInput,
  result: 1 | 0.5 | 0,
  chance: number,
  gap: number,
  streak: number,
  deltas: JobTrust
): TrustFactor[] {
  const margin = input.pointsFor - input.pointsAgainst;
  const candidates: [JobMeter, JobFactorCode | null][] = [
    [
      'fans',
      result === 1 && input.home ? 'home_win' : result === 0 && input.home ? 'home_loss' : null,
    ],
    [
      'owner',
      result === 1 && !input.home ? 'road_win' : result === 0 && !input.home ? 'road_loss' : null,
    ],
    ['owner', result === 1 && chance < M.UPSET_BELOW ? 'upset_win' : null],
    ['owner', result === 0 && chance > M.UPSET_ABOVE ? 'upset_loss' : null],
    ['lockerRoom', result === 1 && margin >= M.BIG_MARGIN ? 'big_win' : null],
    ['lockerRoom', result === 1 && margin <= M.CLOSE_MARGIN ? 'close_win' : null],
    ['lockerRoom', result === 0 && margin <= -M.BIG_MARGIN ? 'blowout_loss' : null],
    ['owner', gap >= M.GOAL_GAP_FACTOR ? 'ahead_of_goal' : null],
    ['owner', gap <= -M.GOAL_GAP_FACTOR ? 'behind_goal' : null],
    ['lockerRoom', Math.abs(streak) >= M.STREAK_LENGTH ? 'streak' : null],
  ];
  return candidates
    .flatMap(([meter, code]) => (code === null ? [] : [{ meter, delta: deltas[meter], code }]))
    .filter((factor) => factor.delta !== 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
}

export function gameTrust(input: GameTrustInput): GameTrustChange {
  const result = resultOf(input);
  const chance = winChance(input);
  const surprise = result - chance;
  const gamesAfter = input.gamesBefore + 1;
  const gap = clamp(
    input.winsBefore + result - input.expectedWinRate * gamesAfter,
    -M.OWNER_GAP_CAP,
    M.OWNER_GAP_CAP
  );
  const streak = streakAfter(input.streakBefore, result);
  const margin = input.pointsFor - input.pointsAgainst;

  const homeResult = input.home ? (result === 1 ? 1 : result === 0 ? -1 : 0) : 0;
  const highScore = input.pointsFor >= M.FANS_HIGH_SCORE ? 1 : 0;
  const streakEffect = Math.abs(streak) >= M.STREAK_LENGTH ? Math.sign(streak) : 0;

  const deltas: JobTrust = {
    owner: bySign(M.OWNER_SURPRISE * surprise + M.OWNER_GOAL_GAP * gap, result),
    fans: bySign(M.FANS_SURPRISE * surprise + homeResult + highScore, result),
    lockerRoom: bySign(
      M.ROOM_MARGIN * clamp(margin / M.ROOM_MARGIN_UNIT, -M.ROOM_MARGIN_CAP, M.ROOM_MARGIN_CAP) +
        streakEffect,
      result
    ),
  };
  return {
    deltas,
    factors: factorsOf(input, result, chance, gap, streak, deltas),
    streakAfter: streak,
  };
}

export interface AppliedGame {
  after: JobTrust;
  /** What the game really moved, once the values are held between 0 and 100 */
  deltas: JobTrust;
  score: number;
  factors: TrustFactor[];
  streakAfter: number;
}

export function applyGame(before: JobTrust, input: GameTrustInput): AppliedGame {
  const change = gameTrust(input);
  const after: JobTrust = {
    owner: clampTrust(before.owner + change.deltas.owner),
    fans: clampTrust(before.fans + change.deltas.fans),
    lockerRoom: clampTrust(before.lockerRoom + change.deltas.lockerRoom),
  };
  return {
    after,
    deltas: {
      owner: after.owner - before.owner,
      fans: after.fans - before.fans,
      lockerRoom: after.lockerRoom - before.lockerRoom,
    },
    score: jobScore(after),
    factors: change.factors,
    streakAfter: change.streakAfter,
  };
}
