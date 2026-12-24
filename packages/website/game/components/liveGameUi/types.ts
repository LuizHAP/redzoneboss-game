import type { GuidedGameState } from '@endzone/database/schema/users';
import type { ReactNode } from 'react';

import type { GameInitialization, TeamInfo } from '@game/lib/gamePlay/types';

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
  /** What the game page read on the server for the game to start from */
  initialization: GameInitialization;
  /** Optional back URL */
  backUrl?: string;
  /** A watched game: its final leads back to the round instead of closing the week. */
  spectator?: { onLeave: () => void; leaveLabel: string };
  /** A demo: the final shows these actions in place of "Continue to Next Week". Sim to End stays. */
  demo?: { finalActions: (score: { home: number; away: number }) => ReactNode };
  /** Absent on a watched game, which never shows the guided first game. */
  guidedGame?: GuidedGameState;
  /** Optional className */
  className?: string;
}
