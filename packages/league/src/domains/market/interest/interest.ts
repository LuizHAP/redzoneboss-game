import type { InterestLevel } from '@endzone/shared/types/market';

import {
  ACCEPT_INTEREST,
  INTEREST_WEIGHTS,
  MONEY_FLOOR_RATIO,
  MONEY_SPAN_RATIO,
  WARM_INTEREST,
  YEARS_PENALTY,
} from '../marketThresholds/marketThresholds';

export interface InterestInput {
  salary: number;
  years: number;
  askSalary: number;
  askYears: number;
  winPercentage: number;
  startsAtPosition: boolean;
}

export interface Interest {
  score: number;
  level: InterestLevel;
  accepts: boolean;
  factors: { money: number; years: number; record: number; starter: number };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function interest(input: InterestInput): Interest {
  const ratio = input.askSalary > 0 ? input.salary / input.askSalary : 1;
  const money =
    clamp((ratio - MONEY_FLOOR_RATIO) / MONEY_SPAN_RATIO, 0, 1) * INTEREST_WEIGHTS.money;
  const years = Math.max(
    0,
    INTEREST_WEIGHTS.years - YEARS_PENALTY * Math.abs(input.years - input.askYears)
  );
  const record = clamp(input.winPercentage, 0, 1) * INTEREST_WEIGHTS.record;
  const starter = input.startsAtPosition ? INTEREST_WEIGHTS.starter : 0;
  const score = money + years + record + starter;
  const level = score >= ACCEPT_INTEREST ? 'hot' : score >= WARM_INTEREST ? 'warm' : 'cold';
  return {
    score,
    level,
    accepts: score >= ACCEPT_INTEREST,
    factors: { money, years, record, starter },
  };
}
