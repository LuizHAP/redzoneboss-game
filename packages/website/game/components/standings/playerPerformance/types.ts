import type { StatLeadersRead } from '@game/server/data/stats/types';

export interface PlayerPerformanceProps {
  leaders: StatLeadersRead | null;
  isLoading?: boolean;
  onPlayerClick?: (playerId: string) => void;
}
