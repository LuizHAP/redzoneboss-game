export interface GameBoxScoreTeam {
  totalYards: number;
  passingYards: number;
  rushingYards: number;
  turnovers: number;
  firstDowns: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  possessions: number;
  punts: number;
}

export interface GameBoxScore {
  home: GameBoxScoreTeam;
  away: GameBoxScoreTeam;
}
