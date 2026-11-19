import type { Random } from '../types';
import { ROOKIE_NAMES } from './rookieFullNames';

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
export function freshName(
  random: Random,
  taken: Set<string>
): { firstName: string; lastName: string } {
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
