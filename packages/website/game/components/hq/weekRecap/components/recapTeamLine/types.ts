import type { HubWeekRecap } from '@endzone/shared/types/hub';

export interface RecapTeamLineProps {
  recap: Pick<HubWeekRecap, 'teamGame' | 'offReason'>;
  teamId: string;
}
