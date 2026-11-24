import type { PlayerStats } from '@endzone/database/schema/playerStats';
import type { PlayerStatLine } from '@endzone/shared/types/playerPage';

export function statLineOf(row: PlayerStats): PlayerStatLine {
  const n = (value: number | null) => value ?? 0;
  return {
    gamesPlayed: n(row.gamesPlayed),
    attempts: n(row.attempts),
    completions: n(row.completions),
    passingYards: n(row.passingYards),
    passingTouchdowns: n(row.passingTouchdowns),
    interceptions: n(row.interceptions),
    carries: n(row.carries),
    rushingYards: n(row.rushingYards),
    rushingTouchdowns: n(row.rushingTouchdowns),
    targets: n(row.targets),
    receptions: n(row.receptions),
    receivingYards: n(row.receivingYards),
    receivingTouchdowns: n(row.receivingTouchdowns),
    tackles: n(row.tackles),
    sacks: n(row.sacks),
    forcedFumbles: n(row.forcedFumbles),
    defensiveInterceptions: n(row.defensiveInterceptions),
    fieldGoalsMade: n(row.fieldGoalsMade),
    fieldGoalsAttempted: n(row.fieldGoalsAttempted),
    extraPointsMade: n(row.extraPointsMade),
    extraPointsAttempted: n(row.extraPointsAttempted),
    punts: n(row.punts),
    puntYards: n(row.puntYards),
  };
}
