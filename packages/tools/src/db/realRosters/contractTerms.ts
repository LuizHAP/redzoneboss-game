import type { ContractRecord, ContractTerms } from './types';

export const SEASON = 2026;
export const LEAGUE_MINIMUMS = { rookie: 795_000, veteran: 1_125_000 };

export function contractTerms(
  contract: ContractRecord | undefined,
  experience: number
): ContractTerms {
  if (contract === undefined) {
    return {
      salary: experience === 0 ? LEAGUE_MINIMUMS.rookie : LEAGUE_MINIMUMS.veteran,
      contractYears: 1,
    };
  }
  const millions = contract.capNumbers.get(SEASON) ?? contract.apy;
  return {
    salary: Math.round(millions * 1_000_000),
    contractYears: Math.max(1, contract.yearSigned + contract.years - SEASON),
  };
}
