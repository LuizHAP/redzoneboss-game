import type { Database } from '@endzone/database/types';
import { ROSTER_LIMITS } from '@endzone/shared/constants/app';
import type { OfferResult } from '@endzone/shared/types/market';

import { readTeamCap, type MarketScope } from './marketContext';
import { askingContract } from '../../domains/market/askingContract/askingContract';
import { interest } from '../../domains/market/interest/interest';
import { marketWindow } from '../../domains/market/marketWindow/marketWindow';
import { startsAtPosition } from '../../domains/market/startsAtPosition/startsAtPosition';
import { validateOffer } from '../../domains/market/validateOffer/validateOffer';
import { weekOfMove } from '../../domains/news/marketNews/weekOfMove/weekOfMove';
import {
  lockCareer,
  readFreeAgents,
  readSeasonStatus,
  readWinPercentage,
  signPlayer,
} from '../../repositories/market/marketRows';
import { readSeasonClock } from '../../repositories/market/readSeasonClock';
import { recordSigningNews } from '../news/recordSigningNews';

export interface Offer {
  playerId: string;
  salary: number;
  years: number;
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
    const sameSpot = players
      .filter((p) => p.position === target.position && p.status === 'active')
      .map((p) => p.overall);
    const answer = interest({
      salary: offer.salary,
      years: offer.years,
      askSalary: ask.salary,
      askYears: ask.years,
      winPercentage: await readWinPercentage(tx, scope.seasonId, scope.teamId),
      startsAtPosition: startsAtPosition(target.position, target.overall, sameSpot),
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
    if (squad === 'active') {
      await recordSigningNews(tx, {
        seasonId: scope.seasonId,
        week: weekOfMove(await readSeasonClock(tx, scope.seasonId)),
        activeBefore: new Map([[scope.teamId, { [target.position]: sameSpot }]]),
        moves: [
          {
            playerId: target.playerId,
            teamId: scope.teamId,
            position: target.position,
            overall: target.overall,
            years: offer.years,
            squad,
          },
        ],
      });
    }
    return { accepted: true, salary: offer.salary, years: offer.years, squad };
  });
}
