import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import type { RenewalRow, RenewalsPage } from '@endzone/shared/types/renewal';
import { eq } from 'drizzle-orm';

import { expiringPlayers, readRenewalContext, type RenewalContext } from './renewalContext';
import { askingContract } from '../../domains/market/askingContract/askingContract';
import type { MarketScope } from '../market/marketContext';

export function renewalRows(context: RenewalContext): RenewalRow[] {
  return expiringPlayers(context).map((player) => {
    const state = context.states.get(player.playerId);
    const ask = askingContract({
      position: player.position,
      overall: player.overall,
      age: player.age,
      unsignedWeeks: 0,
      minimumSalary: context.rules.veteranMinimumSalary,
    });
    const renewed = state?.salary != null && state.years != null;
    return {
      playerId: player.playerId,
      name: player.name,
      position: player.position,
      overall: player.overall,
      age: player.age,
      salary: player.salary,
      askSalary: ask.salary,
      askYears: ask.years,
      status: renewed ? 'renewed' : state?.refusal != null ? 'refused' : 'to_renew',
      renewedSalary: renewed ? (state.salary ?? null) : null,
      renewedYears: renewed ? (state.years ?? null) : null,
      refusal: renewed ? null : (state?.refusal ?? null),
    };
  });
}

export async function loadRenewalsPage(
  db: Database,
  scope: MarketScope
): Promise<RenewalsPage | null> {
  const context = await readRenewalContext(db, scope);
  const rows = renewalRows(context);
  if (rows.length === 0) return null;
  const [season] = await db
    .select({ year: seasons.year })
    .from(seasons)
    .where(eq(seasons.id, scope.seasonId));
  const renewedCount = rows.filter((row) => row.status === 'renewed').length;
  return {
    window: context.seasonStatus === 'completed' ? 'open' : 'closed',
    year: (season?.year ?? 0) + 1,
    payroll: context.payroll,
    cap: context.rules.salaryCap,
    floor: context.rules.salaryFloor,
    space: context.rules.salaryCap - context.payroll,
    minimumSalary: context.rules.veteranMinimumSalary,
    rows,
    renewedCount,
    leavingCount: rows.length - renewedCount,
  };
}
