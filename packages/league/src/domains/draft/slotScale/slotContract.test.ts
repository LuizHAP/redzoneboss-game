import { SALARY_CAP } from '@endzone/shared/constants/app';
import { describe, expect, it } from 'vitest';

import { FIRST_PICK_SALARY, slotContract } from './slotContract';

describe('slotContract', () => {
  it('pays the first pick the top salary and the last the rookie minimum', () => {
    expect(slotContract(1).salary).toBe(FIRST_PICK_SALARY);
    expect(slotContract(224).salary).toBe(SALARY_CAP.ROOKIE_MINIMUM);
  });

  it('never rises as the pick number grows and never drops below the minimum', () => {
    let previous = Infinity;
    for (let overall = 1; overall <= 224; overall++) {
      const { salary } = slotContract(overall);
      expect(salary).toBeLessThanOrEqual(previous);
      expect(salary).toBeGreaterThanOrEqual(SALARY_CAP.ROOKIE_MINIMUM);
      previous = salary;
    }
  });

  it('signs every pick for four years', () => {
    expect(slotContract(1).years).toBe(4);
    expect(slotContract(150).years).toBe(4);
  });
});
