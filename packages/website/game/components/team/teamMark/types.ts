import type { HubTeamSummary } from '@endzone/shared/types/hub';

export type TeamMarkSize = 'xs' | 'sm' | 'md' | 'lg';

export type TeamMarkTeam = Pick<
  HubTeamSummary,
  'city' | 'name' | 'abbreviation' | 'primaryColor' | 'secondaryColor'
> & {
  logoUrl?: string | null | undefined;
};

export interface TeamMarkProps {
  team: TeamMarkTeam;
  size?: TeamMarkSize;
  className?: string;
}
