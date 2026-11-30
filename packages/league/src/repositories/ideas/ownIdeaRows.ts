import { ideaVotes, ideas } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import type { MyIdea } from '@endzone/shared/types/ideas';
import { asc, desc, eq, sql } from 'drizzle-orm';

export async function selectOwnIdeas(db: Database, userId: string): Promise<MyIdea[]> {
  const rows = await db
    .select({
      id: ideas.id,
      title: ideas.title,
      description: ideas.description,
      moderation: ideas.moderation,
      declineReason: ideas.declineReason,
      status: ideas.status,
      showUsername: ideas.showUsername,
      createdAt: ideas.createdAt,
      votes: sql<
        number | null
      >`case when ${ideas.moderation} = 'approved' then (select count(*)::int from ${ideaVotes} where ${ideaVotes.ideaId} = ${ideas.id}) end`,
    })
    .from(ideas)
    .where(eq(ideas.userId, userId))
    .orderBy(desc(ideas.createdAt), asc(ideas.id));
  return rows.map((row) => ({ ...row, createdAt: new Date(row.createdAt).toISOString() }));
}
