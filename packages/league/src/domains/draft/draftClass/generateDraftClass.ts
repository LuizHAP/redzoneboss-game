import type { PotentialGrade } from '@endzone/shared/types/draft';

import {
  GRADE_SHARES,
  MAX_AGE,
  MIN_AGE,
  POSITION_COUNTS,
  RANGE_WIDTH,
  RATING_MAX,
  RATING_MEAN,
  RATING_MIN,
  RATING_SPREAD,
} from './constants';
import type { ClassContext, GeneratedProspect } from './types';
import { freshName } from '../../offseason/rookieNames/freshName';
import type { Random } from '../../offseason/types';
import { prospectValue } from '../prospectValue/prospectValue';

function gradesByCeiling(
  ceilings: readonly number[],
  overalls: readonly number[]
): PotentialGrade[] {
  const order = ceilings
    .map((_ceiling, index) => index)
    .sort((a, b) => ceilings[b]! - ceilings[a]! || overalls[b]! - overalls[a]! || a - b);
  const grades: PotentialGrade[] = Array.from({ length: ceilings.length }, () => 'D');
  let cursor = 0;
  let cumulative = 0;
  for (const [grade, share] of GRADE_SHARES) {
    cumulative += share;
    const end = Math.round(cumulative * order.length);
    for (; cursor < end; cursor++) grades[order[cursor]!] = grade;
  }
  return grades;
}

function draw(position: string, context: ClassContext, random: Random): GeneratedProspect {
  const name = freshName(random, context.takenNames);
  const age = random.nextInt(MIN_AGE, MAX_AGE);
  const overallRating = Math.min(
    RATING_MAX,
    Math.max(RATING_MIN, Math.round(random.bellCurve(RATING_MEAN, RATING_SPREAD)))
  );
  const body = context.bodyOf(position);
  const rangeLow = overallRating - random.nextInt(0, RANGE_WIDTH);
  return {
    ...name,
    position,
    age,
    height: body.height + random.nextInt(-2, 2),
    weight: body.weight + random.nextInt(-10, 10),
    college: random.pick([...context.colleges]),
    overallRating,
    potential: 'D',
    rangeLow,
    rangeHigh: rangeLow + RANGE_WIDTH,
    rank: 0,
  };
}

export function generateDraftClass(context: ClassContext, random: Random): GeneratedProspect[] {
  const prospects: GeneratedProspect[] = [];
  for (const [position, count] of Object.entries(POSITION_COUNTS)) {
    for (let index = 0; index < count; index++) prospects.push(draw(position, context, random));
  }
  const grades = gradesByCeiling(
    prospects.map((p) => context.ceilingOf(p)),
    prospects.map((p) => p.overallRating)
  );
  prospects.forEach((prospect, index) => {
    prospect.potential = grades[index]!;
  });
  const byName = (p: GeneratedProspect) => `${p.lastName} ${p.firstName}`;
  prospects.sort(
    (a, b) => prospectValue(b) - prospectValue(a) || byName(a).localeCompare(byName(b))
  );
  return prospects.map((prospect, index) => ({ ...prospect, rank: index + 1 }));
}
