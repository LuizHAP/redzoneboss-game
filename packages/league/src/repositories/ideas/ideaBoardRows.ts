import { ideaVotes, ideas } from '@endzone/database/schema/ideas';
import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import type { BoardIdea } from '@endzone/shared/types/ideas';
import { asc, desc, eq, sql } from 'drizzle-orm';

const voteCount = sql<number>`(select count(*)::int from ${ideaVotes} where ${ideaVotes.ideaId} = ${ideas.id})`;

// Neither ideas.user_id nor any users column but the conditional username is selected, so a later
// edit of a component cannot leak the author.
export async function selectBoard(
  db: Database,
  viewerId: string,
  limit: number
): Promise<BoardIdea[]> {
  const rows = await db
    .select({
      id: ideas.id,
      title: ideas.title,
      description: ideas.description,
      status: ideas.status,
      createdAt: ideas.createdAt,
      author: sql<string | null>`case when ${ideas.showUsername} then ${users.username} end`,
      votes: voteCount,
      voted: sql<boolean>`exists (select 1 from ${ideaVotes} where ${ideaVotes.ideaId} = ${ideas.id} and ${ideaVotes.userId} = ${viewerId})`,
    })
    .from(ideas)
    .innerJoin(users, eq(users.id, ideas.userId))
    .where(eq(ideas.moderation, 'approved'))
    .orderBy(desc(voteCount), asc(ideas.createdAt), asc(ideas.id))
    .limit(limit);
  return rows.map((row) => ({ ...row, createdAt: new Date(row.createdAt).toISOString() }));
}
