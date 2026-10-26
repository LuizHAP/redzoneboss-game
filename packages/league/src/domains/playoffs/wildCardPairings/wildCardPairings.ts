import type { Conference, Pairing, SeededTeam } from '../types';

const MATCHUPS: ReadonlyArray<readonly [number, number]> = [
  [2, 7],
  [3, 6],
  [4, 5],
];
const CONFERENCES: readonly Conference[] = ['AFC', 'NFC'];

export function wildCardPairings(seeds: SeededTeam[]): Pairing[] {
  return CONFERENCES.flatMap((conference) => {
    const bySeed = new Map(
      seeds.filter((team) => team.conference === conference).map((team) => [team.seed, team])
    );
    return MATCHUPS.flatMap(([homeSeed, awaySeed]) => {
      const home = bySeed.get(homeSeed);
      const away = bySeed.get(awaySeed);
      if (!home || !away) return [];
      return [{ homeTeamId: home.teamId, awayTeamId: away.teamId, stadiumId: home.stadiumId }];
    });
  });
}
