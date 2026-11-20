import Link from 'next/link';

import { CapCounters } from './components/capCounters/capCounters';
import { ContractsTable } from './components/contractsTable/contractsTable';
import { PayrollSection } from './components/payrollSection/payrollSection';
import type { CapTabProps } from './types';

import { formatMoney } from '@game/lib/market/formatMoney';
import { gamePaths } from '@game/navigation/gamePaths';

export function CapTab({ cap }: CapTabProps) {
  const expiringTotal = cap.expiring.reduce((sum, contract) => sum + contract.salary, 0);
  return (
    <>
      <CapCounters cap={cap} />
      <PayrollSection cap={cap} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(480px,100%),1fr))] items-start gap-4">
        <ContractsTable
          id="expiring-title"
          title="Contracts expiring"
          note="1 year left"
          contracts={cap.expiring}
          column="age"
          empty="No contract ends this season."
          footer={
            <>
              <span>
                {cap.expiring.length} {cap.expiring.length === 1 ? 'contract' : 'contracts'}
              </span>
              <span className="font-semibold text-foreground">
                {formatMoney(expiringTotal)} comes off the payroll if they leave
              </span>
              {cap.expiring.length > 0 && (
                <Link href={gamePaths.renewals} className="font-semibold text-primary">
                  Renew them
                </Link>
              )}
            </>
          }
        />
        <ContractsTable
          id="top-title"
          title="Top salaries"
          contracts={cap.topSalaries}
          column="years"
          empty="No contracts on the roster."
          footer={
            <span>
              To free cap space, release a player from the{' '}
              <Link href={gamePaths.roster} className="font-semibold text-primary">
                Roster
              </Link>
              .
            </span>
          }
        />
      </div>
    </>
  );
}
