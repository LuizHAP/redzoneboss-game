interface ScoreClock {
  scoreDiff: number;
  quarter: number;
  timeRemaining: number;
}

type Magnitudes = readonly [oneScore: number, twoScores: number, threeScores: number];

const OVERTIME = 5;
const CLOSING_SECONDS = 120;
const LATE_SECONDS = 300;

function bandMagnitudes({ quarter, timeRemaining }: ScoreClock): Magnitudes {
  if (quarter <= 2) return [0, 0, 0];
  if (quarter === 3) return [0, 0, 1];
  if (timeRemaining > LATE_SECONDS) return [0, 1, 2];
  if (timeRemaining > CLOSING_SECONDS) return [1, 2, 2];
  return [2, 2, 2];
}

function bucketOf(points: number): 0 | 1 | 2 {
  if (points <= 8) return 0;
  if (points <= 16) return 1;
  return 2;
}

function overtimeShift({ scoreDiff, timeRemaining }: ScoreClock): number {
  if (scoreDiff === 0) return 0;
  if (scoreDiff < 0) return 2;
  return timeRemaining <= CLOSING_SECONDS ? -2 : -1;
}

/** How far the score and the clock push a team off its starting level, -2 (hold the ball) to +2 (open up). */
export function scoreClockShift(input: ScoreClock): number {
  if (input.scoreDiff === 0) return 0;
  if (input.quarter >= OVERTIME) return overtimeShift(input);
  const magnitude = bandMagnitudes(input)[bucketOf(Math.abs(input.scoreDiff))];
  if (magnitude === 0) return 0;
  return input.scoreDiff < 0 ? magnitude : -magnitude;
}
