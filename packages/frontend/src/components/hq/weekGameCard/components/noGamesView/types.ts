import type { HubRecord, HubSeason, HubTeam } from '@endzone/shared/types/hub';

export interface NoGamesViewProps {
  team: HubTeam;
  season: HubSeason;
  record: HubRecord;
}
