import type { LeagueWeekView } from '@endzone/shared/types/leagues';

export interface ReadyButtonProps {
  groupId: string;
  week: number;
  ready: boolean;
  gameState: LeagueWeekView['own']['gameState'];
  againstHuman: boolean;
}
