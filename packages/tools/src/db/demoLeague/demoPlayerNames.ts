import { createRandomGenerator } from '@endzone/engine/randomGenerator';

import { findAthlete, indexAthletes } from './athleteIndex';
import { demoFirstNames, demoLastNames } from './demoNamePools';
import { normalizeName } from './normalizeName';
import type { DemoPlayerName } from './types';

const SEED = 57;
const ATTEMPTS_PER_PLAYER = 1000;

export function generateDemoPlayerNames(
  playerIds: string[],
  athleteNames: string[]
): DemoPlayerName[] {
  const random = createRandomGenerator(SEED);
  const athletes = indexAthletes(athleteNames);
  const taken = new Set<string>();

  return [...playerIds].sort().map((playerId) => {
    for (let attempt = 0; attempt < ATTEMPTS_PER_PLAYER; attempt++) {
      const firstName = random.pick(demoFirstNames);
      const lastName = random.pick(demoLastNames);
      const fullName = `${firstName} ${lastName}`;
      const key = normalizeName(fullName);
      if (!taken.has(key) && findAthlete(athletes, fullName) === undefined) {
        taken.add(key);
        return { playerId, firstName, lastName };
      }
    }
    throw new Error(`The demo name pools ran out of names at ${playerId}.`);
  });
}
