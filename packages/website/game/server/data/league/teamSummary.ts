import { teams } from '@endzone/database/schema/teams';

import type { TeamSummary } from './types';

export const teamSummaryColumns = {
  id: teams.id,
  name: teams.name,
  city: teams.city,
  abbreviation: teams.abbreviation,
  conference: teams.conference,
  division: teams.division,
  primaryColor: teams.primaryColor,
  secondaryColor: teams.secondaryColor,
  logoUrl: teams.logoUrl,
};

export function toTeamSummary<
  Row extends Omit<TeamSummary, 'logoUrl'> & { logoUrl: string | null },
>(row: Row): Omit<Row, 'logoUrl'> & Pick<TeamSummary, 'logoUrl'> {
  const { logoUrl, ...rest } = row;
  return logoUrl === null ? rest : { ...rest, logoUrl };
}
