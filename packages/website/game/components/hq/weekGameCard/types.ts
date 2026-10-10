import type { HubRecord, HubSeason, HubTeam, HubWeekCard } from '@endzone/shared/types/hub';

export interface WeekGameCardProps {
  weekCard: HubWeekCard;
  team: HubTeam;
  season: HubSeason;
  record: HubRecord;
  onOpenGame: (gameId: string) => void;
  onAdvance: () => void;
  isAdvancing: boolean;
  advanceMessage: string;
  failure: string | null;
}
