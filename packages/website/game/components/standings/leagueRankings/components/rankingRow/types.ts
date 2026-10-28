import type { RankedTeam } from '@game/server/data/standings/types';

export interface RankingRowProps {
  team: RankedTeam;
  band: 'top' | 'bottom' | null;
  isOwn: boolean;
  onTeamClick?: (teamId: string) => void;
}
