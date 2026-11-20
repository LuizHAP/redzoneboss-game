import type { RenewalRow, RenewalsPage } from '@endzone/shared/types/renewal';

export function makeRenewalRow(patch: Partial<RenewalRow> = {}): RenewalRow {
  return {
    playerId: 'p1',
    name: 'Marcus Bell',
    position: 'CB',
    overall: 74,
    age: 27,
    salary: 2_100_000,
    askSalary: 3_400_000,
    askYears: 3,
    status: 'to_renew',
    renewedSalary: null,
    renewedYears: null,
    refusal: null,
    ...patch,
  };
}

export function makeRenewalsPage(patch: Partial<RenewalsPage> = {}): RenewalsPage {
  const rows = [
    makeRenewalRow(),
    makeRenewalRow({ playerId: 'p2', name: 'Tyrell Ames', position: 'ILB', overall: 71 }),
  ];
  return {
    window: 'open',
    year: 2027,
    payroll: 268_120_000,
    cap: 301_100_000,
    floor: 253_050_000,
    space: 32_980_000,
    minimumSalary: 795_000,
    rows,
    renewedCount: 0,
    leavingCount: 2,
    ...patch,
  };
}
