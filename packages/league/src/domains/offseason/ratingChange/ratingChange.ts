import type { Random, RatingChangeInput } from '../types';

// Mean change by age: the prime sits around 26-30, decline speeds up past 30.
function meanChange(age: number): number {
  if (age <= 22) return 3;
  if (age <= 25) return 2;
  if (age <= 27) return 1;
  if (age <= 29) return 0;
  if (age <= 31) return -1;
  if (age <= 33) return -2;
  return -3;
}

const PLAYING_TIME_GAMES = 8;
const NOISE = 2;

export function ratingChange(input: RatingChangeInput, random: Random): number {
  const playedEnough = input.age <= 27 && input.gamesPlayed >= PLAYING_TIME_GAMES ? 1 : 0;
  const change = Math.round(meanChange(input.age) + playedEnough + random.bellCurve(0, NOISE));
  let next = input.rating + change;
  if (change > 0) next = Math.min(next, Math.max(input.ceiling, input.rating));
  return Math.min(99, Math.max(1, next));
}
