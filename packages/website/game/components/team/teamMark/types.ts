import type { HubTeamSummary } from '@endzone/shared/types/hub';

export type TeamMarkSize = 'xs' | 'sm' | 'md' | 'lg';

export interface TeamMarkProps {
  team: Pick<
    HubTeamSummary,
    'city' | 'name' | 'abbreviation' | 'primaryColor' | 'secondaryColor'
  > & {
    logoUrl?: string | null | undefined;
  };
  size?: TeamMarkSize;
  className?: string;
}
