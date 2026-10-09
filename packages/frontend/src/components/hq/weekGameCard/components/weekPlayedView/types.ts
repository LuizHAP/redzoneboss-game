import type { HubGame, HubRecord } from '@endzone/shared/types/hub';

export interface WeekPlayedViewProps {
  game: HubGame;
  teamId: string;
  record: HubRecord;
}
