import type { HubGame } from '@endzone/shared/types/hub';

export interface AroundTheLeagueProps {
  games: HubGame[];
  week: number;
  teamId: string;
}
