import { careerPlayers } from '@endzone/database/schema/careerPlayers';
import type { Database } from '@endzone/database/types';
import { and, eq, isNotNull, or } from 'drizzle-orm';

export interface RenewalState {
  playerId: string;
  salary: number | null;
  years: number | null;
  refusal: 'warm' | 'cold' | null;
}

export async function readRenewalStates(db: Database, careerId: string): Promise<RenewalState[]> {
  const rows = await db
    .select({
      playerId: careerPlayers.playerId,
      salary: careerPlayers.renewalSalary,
      years: careerPlayers.renewalYears,
      refusal: careerPlayers.renewalRefusal,
    })
    .from(careerPlayers)
    .where(
      and(
        eq(careerPlayers.careerId, careerId),
        or(isNotNull(careerPlayers.renewalSalary), isNotNull(careerPlayers.renewalRefusal))
      )
    );
  return rows;
}

export async function saveRenewal(
  tx: Database,
  careerId: string,
  playerId: string,
  deal: { salary: number; years: number }
): Promise<void> {
  await tx
    .update(careerPlayers)
    .set({ renewalSalary: deal.salary, renewalYears: deal.years, renewalRefusal: null })
    .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, playerId)));
}

export async function saveRefusal(
  tx: Database,
  careerId: string,
  playerId: string,
  level: 'warm' | 'cold'
): Promise<void> {
  await tx
    .update(careerPlayers)
    .set({ renewalRefusal: level })
    .where(and(eq(careerPlayers.careerId, careerId), eq(careerPlayers.playerId, playerId)));
}

export async function clearRenewals(tx: Database, careerId: string): Promise<void> {
  await tx
    .update(careerPlayers)
    .set({ renewalSalary: null, renewalYears: null, renewalRefusal: null })
    .where(
      and(
        eq(careerPlayers.careerId, careerId),
        or(isNotNull(careerPlayers.renewalSalary), isNotNull(careerPlayers.renewalRefusal))
      )
    );
}
