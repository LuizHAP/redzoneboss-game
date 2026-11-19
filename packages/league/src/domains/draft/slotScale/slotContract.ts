import { SALARY_CAP } from '@endzone/shared/constants/app';

export const FIRST_PICK_SALARY = 11_000_000;
export const LAST_OVERALL = 224;
export const ROOKIE_CONTRACT_YEARS = 4;
const ROUNDING = 10_000;

export function slotContract(overall: number): { salary: number; years: number } {
  const ratio = (SALARY_CAP.ROOKIE_MINIMUM / FIRST_PICK_SALARY) ** (1 / (LAST_OVERALL - 1));
  const raw = FIRST_PICK_SALARY * ratio ** (Math.min(overall, LAST_OVERALL) - 1);
  const salary = Math.max(SALARY_CAP.ROOKIE_MINIMUM, Math.floor(raw / ROUNDING) * ROUNDING);
  return { salary, years: ROOKIE_CONTRACT_YEARS };
}
