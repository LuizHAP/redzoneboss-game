import { teams } from '@endzone/database/schema/teams';
import type { Database } from '@endzone/database/types';
import type { DismissalView } from '@endzone/shared/types/job';
import { inArray } from 'drizzle-orm';

import { toHubTeamSummary } from '../../domains/hub/toHubGame/toHubTeamSummary';
import { readGoal, readOffers, readOpenDismissal } from '../../repositories/job/jobRows';
import { loadRecordsBefore } from '../../repositories/news/loadRecordsBefore';

const NO_RECORD = { wins: 0, losses: 0, ties: 0 };

export async function loadDismissal(db: Database, careerId: string): Promise<DismissalView | null> {
  const dismissal = await readOpenDismissal(db, careerId);
  if (dismissal === null) return null;
  const offers = await readOffers(db, dismissal.id);
  const rows = await db
    .select()
    .from(teams)
    .where(inArray(teams.id, [dismissal.teamId, ...offers.map((offer) => offer.teamId)]));
  const byId = new Map(rows.map((row) => [row.id, row]));
  const old = byId.get(dismissal.teamId);
  if (!old) return null;
  const goal = await readGoal(db, careerId, dismissal.seasonId, dismissal.teamId);
  const record =
    (await loadRecordsBefore(db, dismissal.seasonId, dismissal.week + 1)).get(dismissal.teamId) ??
    NO_RECORD;
  return {
    id: dismissal.id,
    team: toHubTeamSummary(old),
    week: dismissal.week,
    reason: dismissal.reason,
    record,
    goal: goal?.goal ?? 'playoffs',
    trust: { owner: dismissal.owner, fans: dismissal.fans, lockerRoom: dismissal.lockerRoom },
    score: dismissal.jobScore,
    offers: offers.flatMap((offer) => {
      const team = byId.get(offer.teamId);
      if (!team) return [];
      return [
        {
          id: offer.id,
          team: { ...toHubTeamSummary(team), conference: team.conference, division: team.division },
          strengthRank: offer.strengthRank,
          record: { wins: offer.wins, losses: offer.losses, ties: offer.ties },
          goal: offer.goal,
        },
      ];
    }),
  };
}
