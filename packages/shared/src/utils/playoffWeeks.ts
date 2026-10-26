import type { PlayoffRound } from '../types/season';

export const PLAYOFF_ROUNDS: readonly PlayoffRound[] = [
  'wild_card',
  'divisional',
  'conference',
  'super_bowl',
];

export function playoffWeekOf(totalWeeks: number, round: PlayoffRound): number {
  return totalWeeks + 1 + PLAYOFF_ROUNDS.indexOf(round);
}

export function roundOfWeek(totalWeeks: number, week: number): PlayoffRound | null {
  return PLAYOFF_ROUNDS[week - totalWeeks - 1] ?? null;
}

export function nextRound(round: PlayoffRound): PlayoffRound | null {
  return PLAYOFF_ROUNDS[PLAYOFF_ROUNDS.indexOf(round) + 1] ?? null;
}
