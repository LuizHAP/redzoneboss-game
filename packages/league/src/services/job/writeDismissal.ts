import type { CareerJobOffer } from '@endzone/database/schema/careerJob';
import type { Database } from '@endzone/database/types';
import type { DismissalReason, JobTrust } from '@endzone/shared/types/job';
import { v4 as uuidv4 } from 'uuid';

import { chooseOffers } from '../../domains/job/offerChoice/offerChoice';
import { goalForRank } from '../../domains/job/seasonGoal/seasonGoal';
import { insertDismissal } from '../../repositories/job/jobRows';
import { loadRecordsBefore } from '../../repositories/news/loadRecordsBefore';

interface DismissalFacts {
  careerId: string;
  seasonId: string;
  teamId: string;
  week: number;
  reason: DismissalReason;
  trust: JobTrust;
  score: number;
  ranks: Map<string, number>;
}

export async function writeDismissal(db: Database, facts: DismissalFacts): Promise<string> {
  const id = uuidv4();
  const records = await loadRecordsBefore(db, facts.seasonId, facts.week + 1);
  const own = records.get(facts.teamId) ?? { wins: 0, losses: 0, ties: 0 };
  const played = own.wins + own.losses + own.ties;
  const winRate = played === 0 ? 0 : (own.wins + own.ties / 2) / played;
  const candidates = [...facts.ranks.entries()].map(([teamId, strengthRank]) => ({
    teamId,
    strengthRank,
  }));
  const offers: CareerJobOffer[] = chooseOffers(id, facts.teamId, candidates, winRate).map(
    (offer, position) => {
      const record = records.get(offer.teamId) ?? { wins: 0, losses: 0, ties: 0 };
      return {
        id: uuidv4(),
        dismissalId: id,
        teamId: offer.teamId,
        position: position + 1,
        strengthRank: offer.strengthRank,
        wins: record.wins,
        losses: record.losses,
        ties: record.ties,
        goal: goalForRank(offer.strengthRank),
        acceptedAt: null,
      };
    }
  );
  await insertDismissal(
    db,
    {
      id,
      careerId: facts.careerId,
      seasonId: facts.seasonId,
      teamId: facts.teamId,
      week: facts.week,
      reason: facts.reason,
      owner: facts.trust.owner,
      fans: facts.trust.fans,
      lockerRoom: facts.trust.lockerRoom,
      jobScore: facts.score,
      createdAt: new Date().toISOString(),
      resolvedAt: null,
    },
    offers
  );
  return id;
}
