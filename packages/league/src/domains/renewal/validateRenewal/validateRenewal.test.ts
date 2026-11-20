import { describe, expect, it } from 'vitest';

import { validateRenewal, type RenewalCheck } from './validateRenewal';

const ok: RenewalCheck = {
  seasonStatus: 'completed',
  onTeam: true,
  contractYears: 1,
  alreadyRenewed: false,
  salary: 3_000_000,
  years: 3,
  minimumSalary: 795_000,
  capSpace: 10_000_000,
};

describe('validateRenewal', () => {
  it('lets a fitting offer through', () => {
    expect(validateRenewal(ok)).toBeNull();
  });

  it.each(['regular', 'playoffs', 'upcoming'])(
    'is closed while the season is %s',
    (seasonStatus) => {
      expect(validateRenewal({ ...ok, seasonStatus })).toEqual({ reason: 'window_closed' });
    }
  );

  it('refuses a player off the team or with more than one year left', () => {
    expect(validateRenewal({ ...ok, onTeam: false })).toEqual({ reason: 'not_expiring' });
    expect(validateRenewal({ ...ok, contractYears: 2 })).toEqual({ reason: 'not_expiring' });
  });

  it('refuses a second renewal', () => {
    expect(validateRenewal({ ...ok, alreadyRenewed: true })).toEqual({ reason: 'already_renewed' });
  });

  it('refuses years outside 1 to 5', () => {
    for (const years of [0, 6, 2.5]) {
      expect(validateRenewal({ ...ok, years })).toEqual({ reason: 'years_invalid' });
    }
  });

  it('refuses a salary under the minimum', () => {
    expect(validateRenewal({ ...ok, salary: 500_000 })).toEqual({ reason: 'salary_too_low' });
    expect(validateRenewal({ ...ok, salary: Number.NaN })).toEqual({ reason: 'salary_too_low' });
  });

  it('refuses over the cap with the amount missing, and accepts up to it', () => {
    expect(validateRenewal({ ...ok, salary: 10_000_001 })).toEqual({
      reason: 'no_cap_space',
      missing: 1,
    });
    expect(validateRenewal({ ...ok, salary: 10_000_000 })).toBeNull();
  });
});
