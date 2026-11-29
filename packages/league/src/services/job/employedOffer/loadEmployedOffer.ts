import { careers } from '@endzone/database/schema/careers';
import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { EmployedOfferView } from '@endzone/shared/types/job';
import { eq, inArray } from 'drizzle-orm';

import { toHubTeamSummary } from '../../../domains/hub/toHubGame/toHubTeamSummary';
import { readOfferOfSeason } from '../../../repositories/job/employedOfferRows';

export async function loadEmployedOffer(
  db: Database,
  careerId: string,
  seasonId: string
): Promise<EmployedOfferView | null> {
  const offer = await readOfferOfSeason(db, careerId, seasonId);
  if (offer === null || (offer.status !== 'waiting' && offer.status !== 'taken')) return null;
  const [career] = await db.select().from(careers).where(eq(careers.id, careerId)).limit(1);
  if (!career) return null;
  const rows = await db
    .select()
    .from(teams)
    .where(inArray(teams.id, [offer.teamId, career.teamId]));
  const offered = rows.find((row) => row.id === offer.teamId);
  const current = rows.find((row) => row.id === career.teamId);
  if (!offered || !current) return null;
  return {
    id: offer.id,
    team: {
      ...toHubTeamSummary(offered),
      conference: offered.conference,
      division: offered.division,
    },
    strengthRank: offer.strengthRank,
    record: { wins: offer.wins, losses: offer.losses, ties: offer.ties },
    goal: offer.goal,
    status: offer.status,
    currentTeam: toHubTeamSummary(current),
  };
}
