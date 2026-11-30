import type { OpenInjury } from '@endzone/league/repositories/injury/types';

import type { Player } from '@game/lib/roster/types';

export interface PlayerDetailsModalProps {
  player: Player | null;
  injury?: OpenInjury | undefined;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (playerId: string, status: Player['status']) => Promise<void>;
  onRelease: (player: Player) => void;
}
