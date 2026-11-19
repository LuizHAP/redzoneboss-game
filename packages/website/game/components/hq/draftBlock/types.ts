import type { DraftBlockData } from '@endzone/shared/types/draft';

export interface DraftBlockProps {
  draft: DraftBlockData;
  year: number;
}

export interface DraftStat {
  label: string;
  value: string;
  hint: string;
}
