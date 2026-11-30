import { ideaVotes, ideas, type Idea } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';

import { accountForTest } from './accountForTest';

export type IdeaOverrides = Partial<typeof ideas.$inferInsert> & { authorId?: string };

// Writes rows directly, never through the services under test. The default is an approved idea in
// voting, by a freshly signed-up author.
export async function ideaForTest(db: Database, overrides: IdeaOverrides = {}): Promise<Idea> {
  const { authorId, ...fields } = overrides;
  const userId = fields.userId ?? authorId ?? (await accountForTest(db, crypto.randomUUID()));
  const moderation = fields.moderation ?? 'approved';
  const reviewed =
    moderation === 'pending' ? {} : { reviewedBy: userId, reviewedAt: new Date().toISOString() };
  const declined =
    moderation === 'declined' ? { declineReason: fields.declineReason ?? 'Fora do escopo' } : {};
  const [row] = await db
    .insert(ideas)
    .values({
      title: 'Replay das jogadas',
      description: 'Ver o replay de cada jogada depois do jogo.',
      ...reviewed,
      ...declined,
      ...fields,
      userId,
      moderation,
    })
    .returning();
  return row!;
}

export async function votesForTest(db: Database, ideaId: string, count: number): Promise<string[]> {
  const voters: string[] = [];
  for (let n = 0; n < count; n += 1) {
    voters.push(await accountForTest(db, crypto.randomUUID()));
  }
  if (count > 0) {
    await db.insert(ideaVotes).values(voters.map((userId) => ({ ideaId, userId })));
  }
  return voters;
}
