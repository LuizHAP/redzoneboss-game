import type { HubGame } from '@endzone/shared/types/hub';

export interface TeamCalendarProps {
  upcoming: HubGame[];
  results: HubGame[];
  teamId: string;
}
