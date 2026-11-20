import { careers } from '@endzone/database/schema/careers';
import { drafts, type Draft } from '@endzone/database/schema/drafts';
import { seasons } from '@endzone/database/schema/seasons';
import type { Database } from '@endzone/database/types';
import { and, eq, isNull } from 'drizzle-orm';

import { trimTeams } from './trimTeams';
import {
  shortfallMessage,
  weekOneShortfall,
} from '../../domains/market/weekOneShortfall/weekOneShortfall';
import { ConflictError } from '../../errors/apiError';
import { DrizzleLeagueRulesRepository } from '../../repositories/leagueRules/drizzleLeagueRulesRepository';
import { readTeamPlayers } from '../../repositories/market/marketRows';

export const DRAFT_OPEN_MESSAGE = 'The draft is not complete: finish it before week 1';

async function trimOnce(tx: Database, draft: Draft, teamId: string): Promise<void> {
  if (draft.trimmedAt !== null) return;
  const [claimed] = await tx
    .update(drafts)
    .set({ trimmedAt: new Date().toISOString() })
    .where(and(eq(drafts.id, draft.id), isNull(drafts.trimmedAt)))
    .returning({ id: drafts.id });
  if (!claimed) return;
  const rules = await new DrizzleLeagueRulesRepository(tx).getRules();
  await trimTeams(tx, draft.careerId, rules, { only: teamId });
}

async function rosterReady(tx: Database, draft: Draft, teamId: string): Promise<void> {
  const [season] = await tx
    .select({ week: seasons.currentWeek })
    .from(seasons)
    .where(eq(seasons.id, draft.seasonId));
  if ((season?.week ?? 0) > 1) return;
  const players = await readTeamPlayers(tx, draft.careerId, teamId);
  const shortfall = weekOneShortfall(
    players.filter((player) => player.status === 'active').map((player) => player.position)
  );
  if (shortfall !== null) throw ConflictError(shortfallMessage(shortfall));
}

export async function readyForWeekOne(tx: Database, seasonId: string): Promise<void> {
  const [draft] = await tx.select().from(drafts).where(eq(drafts.seasonId, seasonId));
  if (!draft) return;
  if (draft.status === 'open') throw ConflictError(DRAFT_OPEN_MESSAGE);
  const [career] = await tx
    .select({ teamId: careers.teamId })
    .from(careers)
    .where(eq(careers.id, draft.careerId));
  await trimOnce(tx, draft, career!.teamId);
  await rosterReady(tx, draft, career!.teamId);
}
