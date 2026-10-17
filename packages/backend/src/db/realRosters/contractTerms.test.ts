import { leagueRules } from '@endzone/database/schema/schema';
import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { contractTerms, LEAGUE_MINIMUMS } from './contractTerms';
import type { ContractRecord } from './types';

import { initTestDatabase } from '@/tests/testDatabase';

const contract = (overrides: Partial<ContractRecord> = {}): ContractRecord => ({
  gsisId: '00-0036442',
  isActive: true,
  yearSigned: 2023,
  years: 5,
  apy: 55,
  apyCapPct: 0.245,
  capNumbers: new Map([[2026, 37.599784]]),
  ...overrides,
});

describe('contractTerms', () => {
  it('charges the 2026 cap number, in dollars, for the years left', () => {
    expect(contractTerms(contract(), 6)).toEqual({ salary: 37_599_784, contractYears: 2 });
  });

  it('falls back to the yearly average when 2026 has no cap number', () => {
    expect(contractTerms(contract({ capNumbers: new Map() }), 6).salary).toBe(55_000_000);
  });

  it('keeps at least one year on a deal that ends this season', () => {
    expect(contractTerms(contract({ yearSigned: 2024, years: 2 }), 3).contractYears).toBe(1);
  });

  it('pays a player without a contract the league minimum for one year', () => {
    expect(contractTerms(undefined, 0)).toEqual({
      salary: LEAGUE_MINIMUMS.rookie,
      contractYears: 1,
    });
    expect(contractTerms(undefined, 4)).toEqual({
      salary: LEAGUE_MINIMUMS.veteran,
      contractYears: 1,
    });
  });

  it('uses the minimums of the league rules the migrations set', async () => {
    const db = await initTestDatabase({ seed: false });

    const [rules] = await db.select().from(leagueRules).where(eq(leagueRules.id, 'default'));

    expect(LEAGUE_MINIMUMS).toEqual({
      rookie: rules?.rookieMinimumSalary,
      veteran: rules?.veteranMinimumSalary,
    });
  });
});
