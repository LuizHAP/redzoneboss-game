import { stadiums, teams } from '@endzone/database/schema/schema';

import { insertStatement } from './insertStatement';

import { stadiumsData } from '@/db/seeds/data/stadiums';
import { teamsData } from '@/db/seeds/data/teams';

// Players come from the real rosters (yarn db:real-rosters), never from this export.
export function buildReferenceDataSql(): string {
  const statements = [insertStatement(stadiums, stadiumsData), insertStatement(teams, teamsData)];
  return `${statements.join('\n--> statement-breakpoint\n')}\n`;
}
