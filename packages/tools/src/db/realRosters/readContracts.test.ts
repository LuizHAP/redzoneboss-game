import { describe, expect, it } from 'vitest';

import { currentContracts } from './readContracts';

const contract = (overrides: Record<string, unknown>) => ({
  gsis_id: '00-0033873',
  is_active: true,
  year_signed: 2020,
  years: 10,
  apy: 45,
  apy_cap_pct: 0.215,
  season_history: [{ year: '2026', cap_number: 34.65 }],
  ...overrides,
});

describe('currentContracts', () => {
  it('keeps each player’s latest active contract', () => {
    const contracts = currentContracts([
      contract({ year_signed: 2017, years: 3, apy: 4.1 }),
      contract({ year_signed: 2020, years: 10, apy: 45 }),
      contract({ year_signed: 2027, is_active: false, apy: 60 }),
    ]);

    expect(contracts.get('00-0033873')).toMatchObject({ yearSigned: 2020, years: 10, apy: 45 });
  });

  it('reads cap numbers by season and numbers stored as bigint', () => {
    const contracts = currentContracts([
      contract({ year_signed: BigInt(2020), years: BigInt(10) }),
    ]);

    expect(contracts.get('00-0033873')).toMatchObject({ yearSigned: 2020, years: 10 });
    expect(contracts.get('00-0033873')?.capNumbers.get(2026)).toBe(34.65);
  });

  it('skips contracts without a player id', () => {
    expect(currentContracts([contract({ gsis_id: null })]).size).toBe(0);
  });
});
