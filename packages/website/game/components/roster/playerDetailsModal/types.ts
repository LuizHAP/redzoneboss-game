import type { Player } from '@game/lib/roster/types';

export interface PlayerDetailsModalProps {
  player: Player | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateStatus: (playerId: string, status: Player['status']) => Promise<void>;
  onRelease: (player: Player) => void;
}
