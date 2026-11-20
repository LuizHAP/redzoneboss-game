import type { HubRecord, HubSeasonResult, HubTeam } from '@endzone/shared/types/hub';
import type { RenewalLeaving } from '@endzone/shared/types/renewal';

export interface SeasonCompleteViewProps {
  result: HubSeasonResult;
  team: HubTeam;
  record: HubRecord;
  leaving?: RenewalLeaving[];
}
