import type { RenewalReason } from '@endzone/shared/types/renewal';

import {
  MAX_CONTRACT_YEARS,
  MIN_CONTRACT_YEARS,
} from '../../market/marketThresholds/marketThresholds';

export interface RenewalCheck {
  seasonStatus: string;
  onTeam: boolean;
  contractYears: number;
  alreadyRenewed: boolean;
  salary: number;
  years: number;
  minimumSalary: number;
  capSpace: number;
}

export type RenewalRefusal = {
  reason: Exclude<RenewalReason, 'interest_low'>;
  missing?: number;
} | null;

export function validateRenewal(check: RenewalCheck): RenewalRefusal {
  if (check.seasonStatus !== 'completed') return { reason: 'window_closed' };
  if (!check.onTeam || check.contractYears !== 1) return { reason: 'not_expiring' };
  if (check.alreadyRenewed) return { reason: 'already_renewed' };
  if (
    !Number.isInteger(check.years) ||
    check.years < MIN_CONTRACT_YEARS ||
    check.years > MAX_CONTRACT_YEARS
  ) {
    return { reason: 'years_invalid' };
  }
  if (!(check.salary >= check.minimumSalary)) return { reason: 'salary_too_low' };
  if (check.salary > check.capSpace) {
    return { reason: 'no_cap_space', missing: check.salary - check.capSpace };
  }
  return null;
}
