import type { RankingSort, RankingSortColumn } from '../../types';

export interface SortHeaderProps {
  column: RankingSortColumn;
  label: string;
  sort: RankingSort;
  onSort: (column: RankingSortColumn) => void;
  className?: string;
}
