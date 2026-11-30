import 'server-only';

import { ideaVotes, ideas } from '@endzone/database/schema/ideas';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import type { AdminIdea, IdeaModeration } from '@endzone/shared/types/ideas';
import { asc, count, eq, sql } from 'drizzle-orm';

const votesOfApproved = sql<
  number | null
>`case when ${ideas.moderation} = 'approved' then (select count(*)::int from ${ideaVotes} where ${ideaVotes.ideaId} = ${ideas.id}) end`;

export async function listIdeas(
  db: Database,
  filter: IdeaModeration
): Promise<{ ideas: AdminIdea[]; counts: Record<IdeaModeration, number> }> {
  const [rows, tallies] = await Promise.all([
    db
      .select({
        id: ideas.id,
        title: ideas.title,
        description: ideas.description,
        moderation: ideas.moderation,
        status: ideas.status,
        declineReason: ideas.declineReason,
        showUsername: ideas.showUsername,
        authorUsername: users.username,
        createdAt: ideas.createdAt,
        votes: votesOfApproved,
      })
      .from(ideas)
      .innerJoin(users, eq(users.id, ideas.userId))
      .where(eq(ideas.moderation, filter))
      .orderBy(asc(ideas.createdAt), asc(ideas.id)),
    db.select({ moderation: ideas.moderation, n: count() }).from(ideas).groupBy(ideas.moderation),
  ]);
  const counts: Record<IdeaModeration, number> = { pending: 0, approved: 0, declined: 0 };
  for (const tally of tallies) counts[tally.moderation] = tally.n;
  return {
    ideas: rows.map((row) => ({ ...row, createdAt: new Date(row.createdAt).toISOString() })),
    counts,
  };
}
