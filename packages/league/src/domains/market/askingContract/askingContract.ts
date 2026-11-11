import {
  ASK_BASE_OVERALL,
  ASK_PER_SQUARE_POINT,
  ASK_ROUNDING,
  POSITION_PRICE,
  UNSIGNED_MAX_DROP,
  UNSIGNED_WEEKLY_DROP,
} from '../marketThresholds/marketThresholds';

export interface AskInput {
  position: string;
  overall: number;
  age: number;
  unsignedWeeks: number;
  minimumSalary: number;
}

export interface Ask {
  salary: number;
  years: number;
}

function ageFactor(age: number): number {
  if (age >= 34) return 0.6;
  if (age >= 31) return 0.8;
  return 1;
}

function yearsFor(age: number): number {
  if (age <= 26) return 4;
  if (age <= 29) return 3;
  if (age <= 32) return 2;
  return 1;
}

export function askingContract(input: AskInput): Ask {
  const above = Math.max(0, input.overall - ASK_BASE_OVERALL);
  const price = POSITION_PRICE[input.position] ?? 1;
  const drop = Math.min(UNSIGNED_MAX_DROP, input.unsignedWeeks * UNSIGNED_WEEKLY_DROP);
  const premium = above ** 2 * ASK_PER_SQUARE_POINT * price * ageFactor(input.age) * (1 - drop);
  const rounded = Math.round(premium / ASK_ROUNDING) * ASK_ROUNDING;
  return { salary: input.minimumSalary + rounded, years: yearsFor(input.age) };
}
