import type {
  HubGame,
  HubOffWeekReason,
  HubRecord,
  HubSeason,
  HubTeam,
} from '@endzone/shared/types/hub';

export interface ByeViewProps {
  team: HubTeam;
  season: HubSeason;
  record: HubRecord;
  reason: HubOffWeekReason;
  // The team's last completed game, which names the round it lost in.
  lastResult: HubGame | null;
}
