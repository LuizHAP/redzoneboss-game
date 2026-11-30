import { ideaVotes, ideas } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import type { IdeaModeration, IdeaStatus } from '@endzone/shared/types/ideas';
import { and, count, eq, exists, ne, sql } from 'drizzle-orm';

export interface IdeaVoteState {
  moderation: IdeaModeration;
  status: IdeaStatus;
  votes: number;
  voted: boolean;
}

// The guard sits in the statement itself, so a decline that lands between a check and the
// insert cannot leave a vote on a hidden idea.
export async function insertVoteIfOpen(
  db: Database,
  ideaId: string,
  userId: string
): Promise<boolean> {
  const inserted = await db
    .insert(ideaVotes)
    .select(
      db
        .select({
          ideaId: ideas.id,
          userId: sql<string>`${userId}::uuid`.as('user_id'),
          createdAt: sql<string>`now()`.as('created_at'),
        })
        .from(ideas)
        .where(
          and(eq(ideas.id, ideaId), eq(ideas.moderation, 'approved'), ne(ideas.status, 'done'))
        )
    )
    .onConflictDoNothing()
    .returning({ ideaId: ideaVotes.ideaId });
  return inserted.length > 0;
}

export async function deleteVoteIfOpen(
  db: Database,
  ideaId: string,
  userId: string
): Promise<boolean> {
  const open = db
    .select({ one: sql`1` })
    .from(ideas)
    .where(
      and(
        eq(ideas.id, ideaVotes.ideaId),
        eq(ideas.moderation, 'approved'),
        ne(ideas.status, 'done')
      )
    );
  const deleted = await db
    .delete(ideaVotes)
    .where(and(eq(ideaVotes.ideaId, ideaId), eq(ideaVotes.userId, userId), exists(open)))
    .returning({ ideaId: ideaVotes.ideaId });
  return deleted.length > 0;
}

export async function readIdeaVoteState(
  db: Database,
  ideaId: string,
  userId: string
): Promise<IdeaVoteState | null> {
  const [idea] = await db
    .select({ moderation: ideas.moderation, status: ideas.status })
    .from(ideas)
    .where(eq(ideas.id, ideaId));
  if (idea === undefined) {
    return null;
  }
  const [tally] = await db
    .select({
      votes: count(),
      voted: sql<boolean>`coalesce(bool_or(${ideaVotes.userId} = ${userId}), false)`,
    })
    .from(ideaVotes)
    .where(eq(ideaVotes.ideaId, ideaId));
  return { ...idea, votes: tally?.votes ?? 0, voted: tally?.voted ?? false };
}
