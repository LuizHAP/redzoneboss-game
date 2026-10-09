import { insertStatement } from './insertStatement';

import { players, stadiums, teams } from '@/db/schema/schema';
import { generateAllPlayers } from '@/db/seeds/data/players';
import { stadiumsData } from '@/db/seeds/data/stadiums';
import { teamsData } from '@/db/seeds/data/teams';
import { createRandomGenerator } from '@/simulation/randomGenerator';

// The roster generators draw from Math.random. Running them on this seed is what makes every
// export of the same code produce the same players.
export const REFERENCE_DATA_SEED = 20261007;

function generatePlayersFromSeed(): object[] {
  const rng = createRandomGenerator(REFERENCE_DATA_SEED);
  const original = Math.random;
  Math.random = () => rng.next();
  try {
    return generateAllPlayers();
  } finally {
    Math.random = original;
  }
}

export function buildReferenceDataSql(): string {
  const statements = [
    insertStatement(stadiums, stadiumsData),
    insertStatement(teams, teamsData),
    insertStatement(players, generatePlayersFromSeed()),
  ];
  return `${statements.join('\n--> statement-breakpoint\n')}\n`;
}
