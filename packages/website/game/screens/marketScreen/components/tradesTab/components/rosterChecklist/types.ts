import type { TradePlayerRow } from '@endzone/shared/types/trade';

export interface RosterChecklistProps {
  title: string;
  tone: 'give' | 'get';
  players: TradePlayerRow[];
  selected: string[];
  onToggle: (playerId: string) => void;
  idPrefix: string;
}
