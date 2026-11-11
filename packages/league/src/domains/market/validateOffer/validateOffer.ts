import { ROSTER_LIMITS } from '@endzone/shared/constants/app';
import type { MarketWindow, OfferReason } from '@endzone/shared/types/market';

import { MAX_CONTRACT_YEARS, MIN_CONTRACT_YEARS } from '../marketThresholds/marketThresholds';

export interface OfferCheck {
  window: MarketWindow;
  stillFree: boolean;
  salary: number;
  years: number;
  minimumSalary: number;
  capSpace: number;
  activeCount: number;
  practiceSquadCount: number;
}

export type OfferRefusal = { reason: OfferReason; missing?: number } | null;

export function validateOffer(check: OfferCheck): OfferRefusal {
  if (check.window === 'closed') return { reason: 'window_closed' };
  if (!check.stillFree) return { reason: 'not_free' };
  if (
    !Number.isInteger(check.years) ||
    check.years < MIN_CONTRACT_YEARS ||
    check.years > MAX_CONTRACT_YEARS
  ) {
    return { reason: 'years_invalid' };
  }
  if (!(check.salary >= check.minimumSalary)) return { reason: 'salary_too_low' };
  if (
    check.activeCount >= ROSTER_LIMITS.ACTIVE_ROSTER &&
    check.practiceSquadCount >= ROSTER_LIMITS.PRACTICE_SQUAD
  ) {
    return { reason: 'roster_full' };
  }
  if (check.salary > check.capSpace) {
    return { reason: 'no_cap_space', missing: check.salary - check.capSpace };
  }
  return null;
}
