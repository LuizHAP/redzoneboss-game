import type { HubRecord, HubSeasonResult, HubTeam } from '@endzone/shared/types/hub';

export interface SeasonCompleteViewProps {
  result: HubSeasonResult;
  team: HubTeam;
  record: HubRecord;
}
