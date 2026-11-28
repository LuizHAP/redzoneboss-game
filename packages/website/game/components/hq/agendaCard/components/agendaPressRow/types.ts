import type { AgendaPressItem } from '@game/server/data/hub/agenda/types';

export interface AgendaPressRowProps {
  item: AgendaPressItem;
  position: number;
  itemCount: number;
  answered: boolean;
  onAnswered: () => void;
}
