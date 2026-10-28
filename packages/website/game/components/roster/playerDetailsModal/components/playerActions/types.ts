import type { PlayerActionOption } from '@game/components/roster/playerDetailsModal/playerActionOptions';

export interface PlayerActionsProps {
  actions: PlayerActionOption[];
  busy: boolean;
  onAction: (status: PlayerActionOption['action']) => void;
}
