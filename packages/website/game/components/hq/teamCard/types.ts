import type { HubRecord, HubRoster, HubTeam } from '@endzone/shared/types/hub';

export interface TeamCardProps {
  team: HubTeam;
  record: HubRecord;
  roster: Pick<HubRoster, 'averageOverall' | 'count'>;
}
