import { CAREER_START_LIMITS } from '@endzone/league/services/career/careerStartLimits';
import type { CareerLimitScope } from '@endzone/league/services/career/types';

const MINUTE_MS = 60 * 1000;
const HOUR_MS = 60 * MINUTE_MS;

function count(amount: number, unit: string): string {
  return `${amount} ${unit}${amount === 1 ? '' : 's'}`;
}

function wholeUnitsLeft(left: number, unitMs: number): number {
  return Math.max(1, Math.ceil(left / unitMs));
}

export function careerLimitMessage(scope: CareerLimitScope, retryAt: Date, now: Date): string {
  const left = retryAt.getTime() - now.getTime();
  if (scope === 'account') {
    const { careers, windowHours } = CAREER_START_LIMITS.account;
    const hours = wholeUnitsLeft(left, HOUR_MS);
    return `You started ${careers} franchises in the last ${count(windowHours, 'hour')}. Try again in about ${count(hours, 'hour')}.`;
  }
  const minutes = wholeUnitsLeft(left, MINUTE_MS);
  return `Too many new franchises are starting right now. Try again in about ${count(minutes, 'minute')}.`;
}
