import type { TeamInfo } from '@game/lib/gamePlay/types';

export interface LiveGameBroadcastProps {
  /** Game ID */
  gameId: string;
  /** Home team info */
  homeTeam: TeamInfo;
  /** Away team info */
  awayTeam: TeamInfo;
  /** Stadium info */
  stadium?: { id: string; name: string; city: string } | null;
  /** User's team ID (to determine which team the user controls) */
  userTeamId: string | null;
  /** Optional back URL */
  backUrl?: string;
  /** Optional className */
  className?: string;
}
