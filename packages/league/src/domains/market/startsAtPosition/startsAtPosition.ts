import { STARTERS_BY_POSITION } from '../marketThresholds/marketThresholds';

export function startsAtPosition(
  position: string,
  overall: number,
  teamOveralls: number[]
): boolean {
  const starters = STARTERS_BY_POSITION[position] ?? 1;
  const sorted = [...teamOveralls].sort((a, b) => b - a);
  return sorted.length < starters || overall > (sorted[starters - 1] ?? 0);
}
