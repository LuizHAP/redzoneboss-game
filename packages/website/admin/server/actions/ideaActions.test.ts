import { ideas } from '@endzone/database/schema/ideas';
import type { Database } from '@endzone/database/types';
import { ideaForTest } from '@endzone/league/testing/ideaForTest';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { approveIdea } from './approveIdea';
import { declineIdea } from './declineIdea';
import { editIdeaTitle } from './editIdeaTitle';
import { setIdeaStatus } from './setIdeaStatus';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000b711';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000b712';

describe('the idea actions', () => {
  let db: Database;
  let id: string;
  const stored = async () => (await db.select().from(ideas).where(eq(ideas.id, id)))[0]!;

  const everyAction = (ideaId: string, invalid = false) => [
    approveIdea({ id: ideaId }),
    declineIdea({ id: ideaId, reason: invalid ? '' : 'Duplicada' }),
    editIdeaTitle({ id: ideaId, title: invalid ? 'ab' : 'Novo título' }),
    setIdeaStatus({ id: ideaId, status: 'planned' }),
  ];

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
    id = (await ideaForTest(db, { moderation: 'pending', title: 'Título original' })).id;
  });

  it.each([
    ['a player', PLAYER],
    ['a visitor', null],
  ])('answer not found to %s and change nothing, even for an invalid input', async (_who, user) => {
    if (user !== null) signInForTest(user);

    for (const invalid of [false, true]) {
      for (const result of await Promise.all(everyAction(id, invalid))) {
        expect(result).toEqual({ ok: false, error: 'not_found' });
      }
    }
    expect(await stored()).toMatchObject({
      moderation: 'pending',
      title: 'Título original',
      status: 'voting',
    });
  });

  it('lets an admin approve a pending idea', async () => {
    signInForTest(ADMIN);

    expect(await approveIdea({ id })).toEqual({ ok: true, data: null });
    expect(await stored()).toMatchObject({ moderation: 'approved', reviewedBy: ADMIN });
  });

  it('lets an admin decline with a reason, and refuses a blank one', async () => {
    signInForTest(ADMIN);

    for (const reason of ['', '   ']) {
      expect(await declineIdea({ id, reason })).toEqual({
        ok: false,
        error: 'invalid_input',
        message: 'Escreva o motivo da recusa.',
      });
    }
    expect((await stored()).moderation).toBe('pending');

    expect(await declineIdea({ id, reason: 'Duplicada' })).toEqual({ ok: true, data: null });
    expect(await stored()).toMatchObject({ moderation: 'declined', declineReason: 'Duplicada' });
  });

  it('refuses a 201-character reason and a title of 2 or 81 characters', async () => {
    signInForTest(ADMIN);

    expect(await declineIdea({ id, reason: 'a'.repeat(201) })).toMatchObject({
      error: 'invalid_input',
    });
    for (const title of ['ab', 'a'.repeat(81)]) {
      expect(await editIdeaTitle({ id, title })).toMatchObject({
        ok: false,
        error: 'invalid_input',
        message: 'Escreva um título de 3 a 80 caracteres.',
      });
    }
  });

  it('edits the title', async () => {
    signInForTest(ADMIN);

    expect(await editIdeaTitle({ id, title: '  Título novo ' })).toEqual({ ok: true, data: null });
    expect((await stored()).title).toBe('Título novo');
  });

  it('refuses the status of a pending idea and accepts it for an approved one', async () => {
    signInForTest(ADMIN);

    expect(await setIdeaStatus({ id, status: 'planned' })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Só uma ideia aprovada tem status.',
    });
    await approveIdea({ id });
    expect(await setIdeaStatus({ id, status: 'planned' })).toEqual({ ok: true, data: null });
    expect((await stored()).status).toBe('planned');
  });

  it('refuses to approve an idea that is already approved', async () => {
    signInForTest(ADMIN);
    await approveIdea({ id });

    expect(await approveIdea({ id })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Só uma ideia pendente ou recusada pode ser aprovada.',
    });
  });
});
