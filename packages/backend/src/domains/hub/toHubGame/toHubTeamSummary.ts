import type { HubTeamSummary } from '@endzone/shared/types/hub';

import type { HubTeamRow } from './types';

export function toHubTeamSummary(team: HubTeamRow): HubTeamSummary {
  return {
    id: team.id,
    city: team.city,
    name: team.name,
    abbreviation: team.abbreviation,
    primaryColor: team.primaryColor,
    secondaryColor: team.secondaryColor,
    logoUrl: team.logoUrl ?? null,
  };
}
