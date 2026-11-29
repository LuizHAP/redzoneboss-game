import { EMPLOYED_OFFER } from '../jobThresholds/jobThresholds';
import { hash } from '../offerChoice/offerChoice';

export interface EmployedOfferWanted {
  score: number;
  openDismissal: boolean;
  newFirings: number;
}

export function employedOfferWanted(input: EmployedOfferWanted): boolean {
  return !input.openDismissal && input.newFirings > 0 && input.score >= EMPLOYED_OFFER.MIN_SCORE;
}

export function chooseEmployedOffer(seed: string, firedTeamIds: string[]): string {
  const ordered = [...firedTeamIds].sort();
  return ordered[hash(seed) % ordered.length]!;
}
