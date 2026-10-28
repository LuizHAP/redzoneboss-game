import type { SeedingTeam } from './types';

// The 1 seed rests through the Wild Card round; seeds 2-4 host 7-5.
export function seedNote(seed: number, seeding: SeedingTeam[]): string {
  if (seed === 1) return 'Bye';
  if (seed > 4) return '';
  const opponent = seeding.find((team, index) => (team.seed ?? index + 1) === 9 - seed);
  return opponent ? `vs ${9 - seed} ${opponent.abbreviation}` : '';
}
