import type { LeaderCategory } from '@endzone/shared/types/playerPage';

export interface LeaderColumn {
  category: LeaderCategory;
  /** The player_stats column, as getTopStatLeaders orders by it */
  column: string;
  /** Only kickers or punters stand in these leaders */
  position?: 'K' | 'P';
  /** Field goal leaders level on made break on attempted */
  tiebreak?: string;
}

const COLUMNS: Record<LeaderCategory, LeaderColumn> = {
  passingYards: { category: 'passingYards', column: 'passing_yards' },
  passingTouchdowns: { category: 'passingTouchdowns', column: 'passing_touchdowns' },
  rushingYards: { category: 'rushingYards', column: 'rushing_yards' },
  rushingTouchdowns: { category: 'rushingTouchdowns', column: 'rushing_touchdowns' },
  receivingYards: { category: 'receivingYards', column: 'receiving_yards' },
  receivingTouchdowns: { category: 'receivingTouchdowns', column: 'receiving_touchdowns' },
  tackles: { category: 'tackles', column: 'tackles' },
  sacks: { category: 'sacks', column: 'sacks' },
  interceptions: { category: 'interceptions', column: 'defensive_interceptions' },
  fieldGoalsMade: {
    category: 'fieldGoalsMade',
    column: 'field_goals_made',
    position: 'K',
    tiebreak: 'field_goals_attempted',
  },
  extraPointsMade: { category: 'extraPointsMade', column: 'extra_points_made', position: 'K' },
  puntYards: { category: 'puntYards', column: 'punt_yards', position: 'P' },
};

const BY_POSITION: [readonly string[], readonly LeaderCategory[]][] = [
  [['QB'], ['passingYards', 'passingTouchdowns']],
  [
    ['RB', 'FB'],
    ['rushingYards', 'rushingTouchdowns', 'receivingYards', 'receivingTouchdowns'],
  ],
  [
    ['WR', 'TE'],
    ['receivingYards', 'receivingTouchdowns'],
  ],
  [
    ['DE', 'DT', 'NT', 'OLB', 'ILB', 'MLB', 'CB', 'FS', 'SS'],
    ['tackles', 'sacks', 'interceptions'],
  ],
  [['K'], ['fieldGoalsMade', 'extraPointsMade']],
  [['P'], ['puntYards']],
];

/** The leader categories a player of this position is ranked in; none for linemen and snappers */
export function leaderCategoriesOf(position: string): LeaderColumn[] {
  const categories = BY_POSITION.find(([positions]) => positions.includes(position))?.[1] ?? [];
  return categories.map((category) => COLUMNS[category]);
}

export function leaderColumnOf(category: LeaderCategory): LeaderColumn {
  return COLUMNS[category];
}

/** The positions that play a category, in the order of the position groups */
export function positionsOfLeaderCategory(category: LeaderCategory): string[] {
  return BY_POSITION.filter(([, categories]) => categories.includes(category)).flatMap(
    ([positions]) => [...positions]
  );
}
