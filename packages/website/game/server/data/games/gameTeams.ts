import 'server-only';

import { teams } from '@endzone/database/schema/teams';
import { alias } from 'drizzle-orm/pg-core';

export const homeTeams = alias(teams, 'home_teams');
export const awayTeams = alias(teams, 'away_teams');

export function gameTeamColumns(table: typeof homeTeams | typeof awayTeams) {
  return {
    id: table.id,
    name: table.name,
    city: table.city,
    abbreviation: table.abbreviation,
    conference: table.conference,
    division: table.division,
    primaryColor: table.primaryColor,
    secondaryColor: table.secondaryColor,
    logoUrl: table.logoUrl,
  };
}
