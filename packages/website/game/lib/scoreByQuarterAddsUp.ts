import type { GameScore } from '@endzone/shared/types/simulation';

// A finished game reopened has its final score but not the score by quarter
export function scoreByQuarterAddsUp(score: GameScore): boolean {
  const total = (byQuarter: number[]) => byQuarter.reduce((sum, points) => sum + points, 0);
  return total(score.homeByQuarter) === score.home && total(score.awayByQuarter) === score.away;
}
