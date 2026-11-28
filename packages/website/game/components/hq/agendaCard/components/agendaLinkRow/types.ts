import type { AgendaLinkItem } from '@game/server/data/hub/agenda/types';

export interface AgendaLinkRowProps {
  item: AgendaLinkItem;
  position: number;
  itemCount: number;
}
