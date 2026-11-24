import type { HubTeamSummary } from '@endzone/shared/types/hub';
import type { PlayerPage } from '@endzone/shared/types/playerPage';

import type { StatRow } from '@game/lib/players/playerStatBlocks';

export interface PlayerHeaderProps {
  player: PlayerPage['player'];
  team: HubTeamSummary | null;
  headline: StatRow[];
}
