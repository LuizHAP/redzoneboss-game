import type { StatLeader } from '@game/server/data/stats/types';

export type StatCategory =
  | 'passingYards'
  | 'passingTouchdowns'
  | 'rushingYards'
  | 'rushingTouchdowns'
  | 'receivingYards'
  | 'receivingTouchdowns'
  | 'tackles'
  | 'sacks'
  | 'interceptions'
  | 'fieldGoalsMade'
  | 'extraPointsMade'
  | 'puntYards';

export interface StatCategoryOption {
  key: StatCategory;
  label: string;
  statKey: keyof StatLeader;
}

export const STAT_CATEGORIES: StatCategoryOption[] = [
  { key: 'passingYards', label: 'Passing Yards', statKey: 'passingYards' },
  { key: 'passingTouchdowns', label: 'Passing TDs', statKey: 'passingTouchdowns' },
  { key: 'rushingYards', label: 'Rushing Yards', statKey: 'rushingYards' },
  { key: 'rushingTouchdowns', label: 'Rushing TDs', statKey: 'rushingTouchdowns' },
  { key: 'receivingYards', label: 'Receiving Yards', statKey: 'receivingYards' },
  { key: 'receivingTouchdowns', label: 'Receiving TDs', statKey: 'receivingTouchdowns' },
  { key: 'tackles', label: 'Tackles', statKey: 'tackles' },
  { key: 'sacks', label: 'Sacks', statKey: 'sacks' },
  { key: 'interceptions', label: 'Interceptions', statKey: 'defensiveInterceptions' },
  { key: 'fieldGoalsMade', label: 'Field Goals', statKey: 'fieldGoalsMade' },
  { key: 'extraPointsMade', label: 'Extra Points', statKey: 'extraPointsMade' },
  { key: 'puntYards', label: 'Net Punting Yards', statKey: 'puntYards' },
];
