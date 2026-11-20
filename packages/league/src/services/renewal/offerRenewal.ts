import type { Database } from '@endzone/database/types';
import type { RenewalFactor, RenewalResult } from '@endzone/shared/types/renewal';

import { expiringPlayers, readRenewalContext } from './renewalContext';
import { askingContract } from '../../domains/market/askingContract/askingContract';
import { interest } from '../../domains/market/interest/interest';
import { INTEREST_WEIGHTS } from '../../domains/market/marketThresholds/marketThresholds';
import { startsAtPosition } from '../../domains/market/startsAtPosition/startsAtPosition';
import { validateRenewal } from '../../domains/renewal/validateRenewal/validateRenewal';
import { lockCareer, readWinPercentage } from '../../repositories/market/marketRows';
import { saveRefusal, saveRenewal } from '../../repositories/renewal/renewalRows';
import type { MarketScope } from '../market/marketContext';

export interface RenewalOffer {
  playerId: string;
  salary: number;
  years: number;
}

function tone(value: number, weight: number): RenewalFactor['tone'] {
  const share = value / weight;
  return share >= 0.8 ? 'good' : share >= 0.4 ? 'mid' : 'bad';
}

export async function offerRenewal(
  db: Database,
  scope: MarketScope,
  offer: RenewalOffer
): Promise<RenewalResult> {
  return db.transaction(async (tx) => {
    await lockCareer(tx, scope.careerId);
    const context = await readRenewalContext(tx, scope);
    const target = expiringPlayers(context).find((player) => player.playerId === offer.playerId);
    const minimumSalary = context.rules.veteranMinimumSalary;
    const refusal = validateRenewal({
      seasonStatus: context.seasonStatus,
      onTeam: target !== undefined,
      contractYears: target?.contractYears ?? 0,
      alreadyRenewed: context.states.get(offer.playerId)?.salary != null,
      salary: offer.salary,
      years: offer.years,
      minimumSalary,
      capSpace: context.rules.salaryCap - context.payroll,
    });
    if (refusal !== null || target === undefined) {
      return {
        accepted: false,
        reason: refusal?.reason ?? 'not_expiring',
        ...(refusal?.missing !== undefined && { missing: refusal.missing }),
      };
    }
    const ask = askingContract({
      position: target.position,
      overall: target.overall,
      age: target.age,
      unsignedWeeks: 0,
      minimumSalary,
    });
    const answer = interest({
      salary: offer.salary,
      years: offer.years,
      askSalary: ask.salary,
      askYears: ask.years,
      winPercentage: await readWinPercentage(tx, scope.seasonId, scope.teamId),
      startsAtPosition: startsAtPosition(
        target.position,
        target.overall,
        context.players
          .filter(
            (p) =>
              p.playerId !== target.playerId &&
              p.position === target.position &&
              p.status === 'active'
          )
          .map((p) => p.overall)
      ),
    });
    if (!answer.accepts) {
      const level = answer.level === 'warm' ? 'warm' : 'cold';
      await saveRefusal(tx, scope.careerId, target.playerId, level);
      return {
        accepted: false,
        reason: 'interest_low',
        interest: level,
        factors: [
          { tag: 'money', tone: tone(answer.factors.money, INTEREST_WEIGHTS.money) },
          { tag: 'role', tone: tone(answer.factors.starter, INTEREST_WEIGHTS.starter) },
          { tag: 'record', tone: tone(answer.factors.record, INTEREST_WEIGHTS.record) },
        ],
      };
    }
    await saveRenewal(tx, scope.careerId, target.playerId, {
      salary: offer.salary,
      years: offer.years,
    });
    return {
      accepted: true,
      salary: offer.salary,
      years: offer.years,
      space: context.rules.salaryCap - context.payroll - offer.salary,
    };
  });
}
