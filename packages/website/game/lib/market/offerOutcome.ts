import type { OfferReason, OfferResult } from '@endzone/shared/types/market';

import { formatMoney } from './formatMoney';

export type BannerTone = 'good' | 'mid' | 'bad';

export interface OfferBanner {
  tone: BannerTone;
  title: string;
  text: string;
}

export type OfferOutcome =
  | { kind: 'accepted'; salary: number; years: number; squad: 'active' | 'practice_squad' }
  | { kind: 'refused'; reason: OfferReason; missing?: number }
  | { kind: 'failed'; message: string };

export function outcomeOf(result: OfferResult): OfferOutcome {
  return result.accepted
    ? { kind: 'accepted', salary: result.salary, years: result.years, squad: result.squad }
    : {
        kind: 'refused',
        reason: result.reason,
        ...(result.missing !== undefined && { missing: result.missing }),
      };
}

const REFUSALS: Record<Exclude<OfferReason, 'no_cap_space'>, OfferBanner> = {
  interest_low: {
    tone: 'mid',
    title: 'Refused: interest too low',
    text: 'He turned the offer down. Offer closer to his ask, then try again. He stays in the pool for now.',
  },
  roster_full: {
    tone: 'bad',
    title: 'Roster full',
    text: 'Your active list and your practice squad are full. Release a player, then send the offer.',
  },
  salary_too_low: {
    tone: 'bad',
    title: 'Salary too low',
    text: 'That salary is under the league minimum. Offer more.',
  },
  years_invalid: {
    tone: 'bad',
    title: 'Contract length',
    text: 'A contract runs from 1 to 5 years.',
  },
  window_closed: {
    tone: 'bad',
    title: 'Window closed',
    text: 'Free agency is closed during the playoffs. It reopens when the season ends.',
  },
  not_free: {
    tone: 'bad',
    title: 'No longer free',
    text: 'He is not a free agent any more. Go back to the list.',
  },
};

export function noCapSpaceBanner(missing: number, cap: number): OfferBanner {
  return {
    tone: 'bad',
    title: 'No cap space',
    text: `This offer puts the payroll ${formatMoney(missing)} over the ${formatMoney(cap)} cap. Lower the salary, or release a player to free space.`,
  };
}

export function bannerOf(
  outcome: OfferOutcome,
  context: { name: string; cap: number }
): OfferBanner {
  if (outcome.kind === 'failed') {
    return { tone: 'bad', title: 'Offer not sent', text: outcome.message };
  }
  if (outcome.kind === 'accepted') {
    const list = outcome.squad === 'active' ? 'the Active list' : 'the practice squad';
    return {
      tone: 'good',
      title: 'Signed',
      text: `${context.name} joins your team on ${formatMoney(outcome.salary)} a year for ${outcome.years} ${outcome.years === 1 ? 'year' : 'years'}. He is on ${list} and shows in the Roster now.`,
    };
  }
  if (outcome.reason === 'no_cap_space') {
    return noCapSpaceBanner(outcome.missing ?? 0, context.cap);
  }
  return REFUSALS[outcome.reason];
}
