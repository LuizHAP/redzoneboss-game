import type { ProspectRow } from '@admin/lib/prospects/types';

export interface QueueScreenProps {
  /** The week's queue, already chosen and ordered */
  rows: ProspectRow[];
  /** Prospects off X still waiting beyond the week's size */
  waiting: number;
}

export interface QueueCardProps {
  row: ProspectRow;
}
