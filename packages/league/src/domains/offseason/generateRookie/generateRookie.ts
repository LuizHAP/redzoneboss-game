import type { Rookie, RookieContext, RetiringPlayer } from './types';
import { ROOKIE_NAMES } from '../rookieNames/rookieFullNames';
import type { Random } from '../types';

const RATING_MEAN = 58;
const RATING_SPREAD = 6;
const CONTRACT_YEARS = 4;
const NAME_ATTEMPTS = 1000;
const NAMES = [...ROOKIE_NAMES];
const GENERATIONS = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// The checked names with a generation suffix, for a career that used every plain one.
function suffixedName(random: Random, free: (name: string) => boolean): string {
  for (let generation = 0; ; generation++) {
    const suffix = GENERATIONS[generation] ?? String(generation + 2);
    const options = NAMES.map((name) => `${name} ${suffix}`).filter(free);
    if (options.length > 0) return random.pick(options);
  }
}

// A checked name the career has not used yet; a career that used them all reuses one as "II".
function freshName(random: Random, taken: Set<string>): { firstName: string; lastName: string } {
  const free = (name: string) => !taken.has(name.toLowerCase());
  let name: string | undefined;
  for (let attempt = 0; attempt < NAME_ATTEMPTS && name === undefined; attempt++) {
    const pick = random.pick(NAMES);
    if (free(pick)) name = pick;
  }
  name ??= NAMES.find(free) ?? suffixedName(random, free);
  taken.add(name.toLowerCase());
  const [firstName, ...rest] = name.split(' ');
  return { firstName: firstName!, lastName: rest.join(' ') };
}

// The rookie who takes a retiree's place: same position, team, number, roster status and depth
// slot, so every depth chart stays complete.
export function generateRookie(
  retiree: RetiringPlayer,
  context: RookieContext,
  random: Random
): Rookie {
  const body = context.bodyOf(retiree.position);
  return {
    ...freshName(random, context.takenNames),
    position: retiree.position,
    teamId: retiree.teamId,
    number: retiree.number,
    age: random.nextInt(21, 23),
    experience: 0,
    overallRating: Math.min(
      75,
      Math.max(45, Math.round(random.bellCurve(RATING_MEAN, RATING_SPREAD)))
    ),
    height: body.height + random.nextInt(-2, 2),
    weight: body.weight + random.nextInt(-10, 10),
    college: random.pick([...context.colleges]),
    salary: context.salary,
    contractYears: CONTRACT_YEARS,
    status: retiree.status,
    isStarter: retiree.isStarter,
    depthChartPosition: retiree.depthChartPosition,
  };
}
