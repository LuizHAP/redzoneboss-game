import type { Division } from '../types';

export const DIVISIONS: readonly Division[] = ['East', 'North', 'South', 'West'];

// The three ways to pair a conference's four divisions; each year uses the next one.
const INTRA_PAIRINGS: ReadonlyArray<readonly [number, number, number, number]> = [
  [1, 0, 3, 2],
  [2, 3, 0, 1],
  [3, 2, 1, 0],
];

const mod = (n: number, m: number) => ((n % m) + m) % m;

export interface Rotation {
  // The same-conference division a division plays all four teams of.
  intraPartner: (division: Division) => Division;
  // The NFC division an AFC division plays all four teams of, and the reverse.
  interOpponent: (division: Division, conference: 'AFC' | 'NFC') => Division;
  // The other-conference division of the seventeenth game.
  seventeenthOpponent: (division: Division, conference: 'AFC' | 'NFC') => Division;
  afcHostsSeventeenth: boolean;
}

// The NFL's rotation: a 3-year intra-conference cycle, a 4-year inter-conference
// one, and the seventeenth game against the division the inter-conference cycle reaches in two
// years, hosted by the AFC in odd years.
export function nflRotation(year: number): Rotation {
  const intra = INTRA_PAIRINGS[mod(year, 3)]!;
  const shift = mod(year, 4);
  const across = (division: Division, conference: 'AFC' | 'NFC', offset: number) => {
    const index = DIVISIONS.indexOf(division);
    return DIVISIONS[mod(conference === 'AFC' ? index + offset : index - offset, 4)]!;
  };
  return {
    intraPartner: (division) => DIVISIONS[intra[DIVISIONS.indexOf(division)]!]!,
    interOpponent: (division, conference) => across(division, conference, shift),
    seventeenthOpponent: (division, conference) => across(division, conference, shift + 2),
    afcHostsSeventeenth: mod(year, 2) === 1,
  };
}
