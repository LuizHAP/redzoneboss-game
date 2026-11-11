import type { Database } from '@endzone/database/types';
import { ROSTER_LIMITS } from '@endzone/shared/constants/app';
import type { OfferResult } from '@endzone/shared/types/market';

import { readTeamCap, type MarketScope } from './marketContext';
import { askingContract } from '../../domains/market/askingContract/askingContract';
import { interest } from '../../domains/market/interest/interest';
import { STARTERS_BY_POSITION } from '../../domains/market/marketThresholds/marketThresholds';
import { marketWindow } from '../../domains/market/marketWindow/marketWindow';
import { validateOffer } from '../../domains/market/validateOffer/validateOffer';
import {
  lockCareer,
  readFreeAgents,
  readSeasonStatus,
  readWinPercentage,
  signPlayer,
} from '../../repositories/market/marketRows';

export interface Offer {
  playerId: string;
  salary: number;
  years: number;
}

function startsAt(position: string, overall: number, teamOveralls: number[]): boolean {
  const starters = STARTERS_BY_POSITION[position] ?? 1;
  const sorted = [...teamOveralls].sort((a, b) => b - a);
  return sorted.length < starters || overall > (sorted[starters - 1] ?? 0);
}

export async function makeOffer(
  db: Database,
  scope: MarketScope,
  offer: Offer
): Promise<OfferResult> {
  return db.transaction(async (tx) => {
    await lockCareer(tx, scope.careerId);
    const [{ rules, players, cap }, status, pool] = await Promise.all([
      readTeamCap(tx, scope),
      readSeasonStatus(tx, scope.seasonId),
      readFreeAgents(tx, scope.careerId),
    ]);
    const target = pool.find((player) => player.playerId === offer.playerId);
    const minimumSalary = rules.veteranMinimumSalary;
    const refusal = validateOffer({
      window: marketWindow(status),
      stillFree: target !== undefined,
      salary: offer.salary,
      years: offer.years,
      minimumSalary,
      capSpace: cap.space,
      activeCount: players.filter((p) => p.status === 'active').length,
      practiceSquadCount: players.filter((p) => p.status === 'practice_squad').length,
    });
    if (refusal !== null || target === undefined) {
      return {
        accepted: false,
        reason: refusal?.reason ?? 'not_free',
        ...(refusal?.missing !== undefined && { missing: refusal.missing }),
      };
    }
    const ask = askingContract({
      position: target.position,
      overall: target.overall,
      age: target.age,
      unsignedWeeks: target.unsignedWeeks,
      minimumSalary,
    });
    const answer = interest({
      salary: offer.salary,
      years: offer.years,
      askSalary: ask.salary,
      askYears: ask.years,
      winPercentage: await readWinPercentage(tx, scope.seasonId, scope.teamId),
      startsAtPosition: startsAt(
        target.position,
        target.overall,
        players
          .filter((p) => p.position === target.position && p.status === 'active')
          .map((p) => p.overall)
      ),
    });
    if (!answer.accepts) return { accepted: false, reason: 'interest_low' };
    const active = players.filter((p) => p.status === 'active').length;
    const squad = active < ROSTER_LIMITS.ACTIVE_ROSTER ? 'active' : 'practice_squad';
    await signPlayer(tx, scope.careerId, target.playerId, {
      teamId: scope.teamId,
      squad,
      salary: offer.salary,
      years: offer.years,
    });
    return { accepted: true, salary: offer.salary, years: offer.years, squad };
  });
}
