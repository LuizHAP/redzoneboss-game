import { describe, expect, it } from 'vitest';

import { nextSeasonPayroll } from './nextSeasonPayroll';

describe('nextSeasonPayroll', () => {
  it('keeps the contracts that continue', () => {
    expect(
      nextSeasonPayroll([
        { salary: 5, contractYears: 3, renewalSalary: null },
        { salary: 2, contractYears: 2, renewalSalary: null },
      ])
    ).toBe(7);
  });

  it('counts an ending contract at zero until it is renewed', () => {
    const ending = { salary: 4, contractYears: 1, renewalSalary: null };
    expect(nextSeasonPayroll([ending])).toBe(0);
    expect(nextSeasonPayroll([{ ...ending, renewalSalary: 6 }])).toBe(6);
  });
});
