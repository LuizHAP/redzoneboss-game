import type { PlayoffRound } from '@endzone/shared/types/season';

import type { Conference, Pairing, SeededTeam } from '../types';

const CONFERENCES: readonly Conference[] = ['AFC', 'NFC'];

function hosts(a: SeededTeam, b: SeededTeam): boolean {
  if (a.seed !== b.seed) return a.seed < b.seed;
  const record = (a.winPercentage ?? 0) - (b.winPercentage ?? 0);
  return record !== 0 ? record > 0 : a.teamId < b.teamId;
}

function pair(a: SeededTeam, b: SeededTeam): Pairing {
  const [home, away] = hosts(a, b) ? [a, b] : [b, a];
  return { homeTeamId: home.teamId, awayTeamId: away.teamId, stadiumId: home.stadiumId };
}

// NFL reseeding: the highest seed left hosts the lowest one left.
export function nextRoundPairings(round: PlayoffRound, survivors: SeededTeam[]): Pairing[] {
  if (round === 'super_bowl') {
    const [afc, nfc] = CONFERENCES.map((c) => survivors.find((t) => t.conference === c));
    return afc && nfc ? [pair(afc, nfc)] : [];
  }
  return CONFERENCES.flatMap((conference) => {
    const left = survivors
      .filter((t) => t.conference === conference)
      .sort((a, b) => a.seed - b.seed);
    const pairings: Pairing[] = [];
    while (left.length >= 2) pairings.push(pair(left.shift()!, left.pop()!));
    return pairings;
  });
}
