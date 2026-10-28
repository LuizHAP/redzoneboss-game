import type { Player, PositionGroup } from '@game/lib/roster/types';

export interface PlayerTableProps {
  groups: PositionGroup[];
  onOpen: (player: Player) => void;
}
