import { describe, expect, it } from 'vitest';

import { validateOffer, type OfferCheck } from './validateOffer';

const ok: OfferCheck = {
  window: 'open',
  stillFree: true,
  salary: 2_000_000,
  years: 2,
  minimumSalary: 1_000_000,
  capSpace: 5_000_000,
  activeCount: 50,
  practiceSquadCount: 10,
};

describe('validateOffer', () => {
  it('accepts a valid offer', () => {
    expect(validateOffer(ok)).toBeNull();
  });

  it('refuses in a closed window', () => {
    expect(validateOffer({ ...ok, window: 'closed' })).toEqual({ reason: 'window_closed' });
  });

  it('refuses a player who is no longer free', () => {
    expect(validateOffer({ ...ok, stillFree: false })).toEqual({ reason: 'not_free' });
  });

  it.each([0, 6, 1.5, Number.NaN])('refuses %s years', (years) => {
    expect(validateOffer({ ...ok, years })).toEqual({ reason: 'years_invalid' });
  });

  it('refuses a salary below the minimum', () => {
    expect(validateOffer({ ...ok, salary: 999_999 })).toEqual({ reason: 'salary_too_low' });
  });

  it('refuses when the active roster and the practice squad are full', () => {
    expect(validateOffer({ ...ok, activeCount: 53, practiceSquadCount: 16 })).toEqual({
      reason: 'roster_full',
    });
  });

  it('accepts a full active roster while the practice squad has room', () => {
    expect(validateOffer({ ...ok, activeCount: 53, practiceSquadCount: 15 })).toBeNull();
  });

  it('says how much is missing under the cap', () => {
    expect(validateOffer({ ...ok, capSpace: 1_500_000 })).toEqual({
      reason: 'no_cap_space',
      missing: 500_000,
    });
  });

  it('checks the window before anything else', () => {
    expect(validateOffer({ ...ok, window: 'closed', years: 0, capSpace: 0 })).toEqual({
      reason: 'window_closed',
    });
  });
});
