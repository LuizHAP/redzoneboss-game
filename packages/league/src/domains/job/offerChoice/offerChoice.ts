import { OFFERS } from '../jobThresholds/jobThresholds';

export interface OfferCandidate {
  teamId: string;
  strengthRank: number;
}

export function hash(text: string): number {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  }
  return value >>> 0;
}

export function offerCount(winRate: number): number {
  if (winRate >= OFFERS.FIVE_FROM_WIN_RATE) return OFFERS.MAX;
  return winRate >= OFFERS.FOUR_FROM_WIN_RATE ? OFFERS.MAX - 1 : OFFERS.MIN;
}

// Evenly spaced picks over the teams by strength, each moved by a seeded jitter inside its slot,
// so a list spans strong and weak teams and the same seed gives the same list.
export function chooseOffers(
  seed: string,
  oldTeamId: string,
  candidates: OfferCandidate[],
  winRate: number
): OfferCandidate[] {
  const pool = candidates
    .filter((c) => c.teamId !== oldTeamId)
    .sort((a, b) => a.strengthRank - b.strengthRank || a.teamId.localeCompare(b.teamId));
  const count = Math.min(offerCount(winRate), pool.length);
  const slot = pool.length / count;
  const taken = new Set<number>();
  for (let i = 0; i < count; i += 1) {
    const jitter = hash(`${seed}:${i}`) % Math.max(1, Math.floor(slot));
    let index = Math.min(pool.length - 1, Math.floor(i * slot) + jitter);
    while (taken.has(index)) index = (index + 1) % pool.length;
    taken.add(index);
  }
  return [...taken].sort((a, b) => a - b).map((index) => pool[index]!);
}
