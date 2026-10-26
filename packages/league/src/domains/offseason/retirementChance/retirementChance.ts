// Chance to retire by the age a player turns, before the rating adjusts it.
const BY_AGE: ReadonlyArray<readonly [number, number]> = [
  [38, 0.7],
  [36, 0.45],
  [34, 0.25],
  [32, 0.12],
  [30, 0.05],
];
const SPECIALISTS = new Set(['K', 'P', 'LS']);
const SPECIALIST_YEARS = 4;
const MAX_CHANCE = 0.95;

export function retirementChance(player: { age: number; rating: number; position: string }) {
  const age = SPECIALISTS.has(player.position) ? player.age - SPECIALIST_YEARS : player.age;
  const base = BY_AGE.find(([from]) => age >= from)?.[1] ?? 0;
  const byRating = player.rating < 65 ? 1.5 : player.rating >= 85 ? 0.5 : 1;
  return Math.min(MAX_CHANCE, base * byRating);
}
