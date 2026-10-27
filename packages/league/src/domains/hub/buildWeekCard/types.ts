import type { HubGame, HubSeason } from '@endzone/shared/types/hub';
import type { PlayoffFinish } from '@endzone/shared/types/season';

export interface BuildWeekCardInput {
  currentWeek: number;
  teamId: string;
  teamGames: HubGame[];
  strength: { home: number; away: number } | null;
  season: Pick<HubSeason, 'status' | 'totalWeeks'>;
  // The team's seed and the round it lost in; both null outside the playoffs.
  playoff: { seed: number | null; finish: PlayoffFinish | null };
}
