import { careers } from '@endzone/database/schema/careers';
import type { CoachFiring } from '@endzone/database/schema/coachFirings';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

import {
  chooseEmployedOffer,
  employedOfferWanted,
} from '../../../domains/job/employedOffer/employedOfferRule';
import type { EmployedOfferFacts } from '../../../domains/job/employedOffer/types';
import { jobScore } from '../../../domains/job/jobStatus/jobStatus';
import { JOB_START } from '../../../domains/job/jobThresholds/jobThresholds';
import { goalForRank } from '../../../domains/job/seasonGoal/seasonGoal';
import { insertEmployedOffer } from '../../../repositories/job/employedOfferRows';
import { readLatestStandings, readOpenDismissal } from '../../../repositories/job/jobRows';

const MIDDLE_RANK = 16;

export interface OfferEmployedJobInput {
  careerId: string;
  seasonId: string;
  firings: CoachFiring[];
  ranks: Map<string, number>;
}

// A repeat of the same close makes no second offer: the career and season are unique.
export async function offerEmployedJob(
  tx: Database,
  input: OfferEmployedJobInput
): Promise<EmployedOfferFacts | null> {
  const { careerId, seasonId, firings, ranks } = input;
  const [career] = await tx.select().from(careers).where(eq(careers.id, careerId)).limit(1);
  if (!career) return null;
  const [latest] = await readLatestStandings(tx, careerId, seasonId, career.teamId, 1);
  const score =
    latest?.jobScore ??
    jobScore({
      owner: JOB_START.NEW_CAREER,
      fans: JOB_START.NEW_CAREER,
      lockerRoom: JOB_START.NEW_CAREER,
    });
  const wanted = employedOfferWanted({
    score,
    openDismissal: (await readOpenDismissal(tx, careerId)) !== null,
    newFirings: firings.length,
  });
  if (!wanted) return null;

  const teamId = chooseEmployedOffer(
    `${careerId}:${seasonId}`,
    firings.map((firing) => firing.teamId)
  );
  const fired = firings.find((firing) => firing.teamId === teamId)!;
  const strengthRank = ranks.get(teamId) ?? MIDDLE_RANK;
  const ownStrengthRank = ranks.get(career.teamId) ?? MIDDLE_RANK;
  const made = await insertEmployedOffer(tx, {
    id: uuidv4(),
    careerId,
    seasonId,
    teamId,
    strengthRank,
    ownStrengthRank,
    wins: fired.wins,
    losses: fired.losses,
    ties: fired.ties,
    goal: goalForRank(strengthRank),
    jobScore: score,
    status: 'waiting',
    createdAt: new Date().toISOString(),
    answeredAt: null,
    movedAt: null,
  });
  return made === null ? null : { rankGap: ownStrengthRank - strengthRank, jobScore: score };
}
