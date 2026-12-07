import type { LeaderCategory } from '@endzone/shared/types/playerPage';

export type StatCategory = LeaderCategory;

export interface StatCategoryOption {
  key: StatCategory;
  label: string;
}

export const STAT_CATEGORIES: StatCategoryOption[] = [
  { key: 'passingYards', label: 'Passing Yards' },
  { key: 'passingTouchdowns', label: 'Passing TDs' },
  { key: 'rushingYards', label: 'Rushing Yards' },
  { key: 'rushingTouchdowns', label: 'Rushing TDs' },
  { key: 'receivingYards', label: 'Receiving Yards' },
  { key: 'receivingTouchdowns', label: 'Receiving TDs' },
  { key: 'tackles', label: 'Tackles' },
  { key: 'sacks', label: 'Sacks' },
  { key: 'interceptions', label: 'Interceptions' },
  { key: 'fieldGoalsMade', label: 'Field Goals' },
  { key: 'extraPointsMade', label: 'Extra Points' },
  { key: 'puntYards', label: 'Net Punting Yards' },
];
