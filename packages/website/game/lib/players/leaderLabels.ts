import type { LeaderCategory } from '@endzone/shared/types/playerPage';

export const LEADER_LABELS: Record<LeaderCategory, string> = {
  passingYards: 'Passing yards',
  passingTouchdowns: 'Passing touchdowns',
  rushingYards: 'Rushing yards',
  rushingTouchdowns: 'Rushing touchdowns',
  receivingYards: 'Receiving yards',
  receivingTouchdowns: 'Receiving touchdowns',
  tackles: 'Tackles',
  sacks: 'Sacks',
  interceptions: 'Interceptions',
  fieldGoalsMade: 'Field goals made',
  extraPointsMade: 'Extra points made',
  puntYards: 'Punt yards',
};
