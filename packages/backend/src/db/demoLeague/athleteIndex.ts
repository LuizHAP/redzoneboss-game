import { normalizeName } from './normalizeName';
import { nameSoundKey } from './soundex';

export interface AthleteIndex {
  byName: Map<string, string>;
  bySound: Map<string, string>;
}

export function indexAthletes(athleteNames: string[]): AthleteIndex {
  const index: AthleteIndex = { byName: new Map(), bySound: new Map() };
  for (const athlete of athleteNames) {
    const normalized = normalizeName(athlete);
    index.byName.set(normalized, athlete);
    index.bySound.set(nameSoundKey(normalized), athlete);
  }
  return index;
}

export function findAthlete(index: AthleteIndex, name: string): string | undefined {
  const normalized = normalizeName(name);
  return index.byName.get(normalized) ?? index.bySound.get(nameSoundKey(normalized));
}
