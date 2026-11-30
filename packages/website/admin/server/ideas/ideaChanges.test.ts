import { ideaVotes, ideas } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import { accountForTest } from '@endzone/league/testing/accountForTest';
import { ideaForTest, votesForTest } from '@endzone/league/testing/ideaForTest';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { approveIdea, declineIdea, editIdeaTitle, setIdeaStatus } from './ideaChanges';

import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000b701';

describe('the idea changes', () => {
  let db: Database;
  const read = async (id: string) => (await db.select().from(ideas).where(eq(ideas.id, id)))[0]!;

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await accountForTest(db, ADMIN);
  });

  describe('approving', () => {
    it('moves a pending idea to approved with the reviewer', async () => {
      const idea = await ideaForTest(db, { moderation: 'pending' });

      expect(await approveIdea(db, { id: idea.id, adminId: ADMIN })).toEqual({ ok: true });

      expect(await read(idea.id)).toMatchObject({
        moderation: 'approved',
        reviewedBy: ADMIN,
        declineReason: null,
      });
      expect((await read(idea.id)).reviewedAt).not.toBeNull();
    });

    it('brings a declined idea back and clears its reason', async () => {
      const idea = await ideaForTest(db, { moderation: 'declined', declineReason: 'Duplicada' });

      expect(await approveIdea(db, { id: idea.id, adminId: ADMIN })).toEqual({ ok: true });

      expect(await read(idea.id)).toMatchObject({
        moderation: 'approved',
        declineReason: null,
        reviewedBy: ADMIN,
      });
    });

    it('does nothing to an approved idea', async () => {
      const idea = await ideaForTest(db);

      expect(await approveIdea(db, { id: idea.id, adminId: ADMIN })).toEqual({ ok: false });
      expect((await read(idea.id)).reviewedBy).not.toBe(ADMIN);
    });
  });

  describe('declining', () => {
    it.each(['pending', 'approved'] as const)('moves a %s idea to declined', async (moderation) => {
      const idea = await ideaForTest(db, { moderation });

      expect(await declineIdea(db, { id: idea.id, adminId: ADMIN, reason: 'Duplicada' })).toEqual({
        ok: true,
      });

      expect(await read(idea.id)).toMatchObject({
        moderation: 'declined',
        declineReason: 'Duplicada',
        reviewedBy: ADMIN,
      });
    });

    it('does nothing to a declined idea and keeps its first reason', async () => {
      const idea = await ideaForTest(db, { moderation: 'declined', declineReason: 'Primeira' });

      expect(await declineIdea(db, { id: idea.id, adminId: ADMIN, reason: 'Segunda' })).toEqual({
        ok: false,
      });
      expect((await read(idea.id)).declineReason).toBe('Primeira');
    });

    it('keeps the votes stored', async () => {
      const idea = await ideaForTest(db);
      await votesForTest(db, idea.id, 3);

      await declineIdea(db, { id: idea.id, adminId: ADMIN, reason: 'Fora do escopo' });

      expect(await db.select().from(ideaVotes)).toHaveLength(3);
    });
  });

  it('edits the title in any state', async () => {
    for (const moderation of ['pending', 'approved', 'declined'] as const) {
      const idea = await ideaForTest(db, { moderation });

      expect(await editIdeaTitle(db, { id: idea.id, title: 'Novo título' })).toEqual({ ok: true });
      expect((await read(idea.id)).title).toBe('Novo título');
    }
  });

  it('tells an unknown idea apart on a title edit', async () => {
    expect(
      await editIdeaTitle(db, { id: '00000000-0000-4000-8000-000000000000', title: 'Novo' })
    ).toEqual({ ok: false });
  });

  describe('setting the status', () => {
    it('works on an approved idea', async () => {
      const idea = await ideaForTest(db);

      expect(await setIdeaStatus(db, { id: idea.id, status: 'planned' })).toEqual({ ok: true });
      expect((await read(idea.id)).status).toBe('planned');
    });

    it.each(['pending', 'declined'] as const)('refuses a %s idea', async (moderation) => {
      const idea = await ideaForTest(db, { moderation });

      expect(await setIdeaStatus(db, { id: idea.id, status: 'done' })).toEqual({ ok: false });
      expect((await read(idea.id)).status).toBe('voting');
    });
  });
});
