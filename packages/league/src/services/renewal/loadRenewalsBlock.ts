import type { Database } from '@endzone/database/types';
import type { RenewalsBlock } from '@endzone/shared/types/renewal';

import { renewalRows } from './loadRenewalsPage';
import { readRenewalContext } from './renewalContext';
import type { MarketScope } from '../market/marketContext';

export async function loadRenewalsBlock(
  db: Database,
  scope: MarketScope
): Promise<RenewalsBlock | null> {
  const context = await readRenewalContext(db, scope);
  if (context.seasonStatus !== 'completed') return null;
  const rows = renewalRows(context);
  if (rows.length === 0) return null;
  const staying = rows.filter((row) => row.status === 'renewed');
  const leaving = rows.filter((row) => row.status !== 'renewed');
  const top = leaving[0];
  return {
    window: 'open',
    total: rows.length,
    renewed: staying.length,
    space: context.rules.salaryCap - context.payroll,
    leaving: leaving.length,
    leavingPlayers: leaving.map(({ playerId, name, position, overall, age, salary }) => ({
      playerId,
      name,
      position,
      overall,
      age,
      salary,
    })),
    topLeaving:
      top === undefined
        ? null
        : {
            name: top.name,
            position: top.position,
            overall: top.overall,
            askSalary: top.askSalary,
            askYears: top.askYears,
          },
  };
}
