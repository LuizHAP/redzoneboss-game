export type AggressivenessLevel = 'conservative' | 'balanced' | 'aggressive';

export type CoachChoice = 'auto' | AggressivenessLevel;

export interface TeamLevelView {
  level: AggressivenessLevel;
  fixed: boolean;
}

export interface GameLevelsView {
  home: TeamLevelView;
  away: TeamLevelView;
}
