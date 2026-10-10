import type { HubTeamSummary } from '@endzone/shared/types/hub';

export interface StrengthSide {
  team: HubTeamSummary;
  value: number;
}

export interface StrengthBarProps {
  left: StrengthSide;
  right: StrengthSide;
}
