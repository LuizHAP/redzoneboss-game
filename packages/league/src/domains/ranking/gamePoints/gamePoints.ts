import { POINTS } from '../rankingThresholds/rankingThresholds';

export interface GamePointsInput {
  pointsFor: number;
  pointsAgainst: number;
  ownRating: number;
  opponentRating: number;
  playoff: boolean;
}

export interface GamePoints {
  base: number;
  bonus: number;
  multiplier: number;
  ratingGap: number;
  points: number;
}

// The bonus rewards a result against a stronger roster; a loss earns nothing and beating a weaker
// team earns the base only.
export function gamePoints(input: GamePointsInput): GamePoints {
  const ratingGap = input.opponentRating - input.ownRating;
  const multiplier = input.playoff ? POINTS.PLAYOFF_MULTIPLIER : 1;
  const won = input.pointsFor > input.pointsAgainst;
  const tied = input.pointsFor === input.pointsAgainst;
  const base = won ? POINTS.WIN : tied ? POINTS.TIE : POINTS.LOSS;
  const cap = won ? POINTS.WIN_BONUS_CAP : POINTS.TIE_BONUS_CAP;
  const bonus =
    base === 0 || ratingGap <= 0
      ? 0
      : Math.min(cap, Math.floor(ratingGap * POINTS.BONUS_PER_RATING_POINT));
  return { base, bonus, multiplier, ratingGap, points: (base + bonus) * multiplier };
}
