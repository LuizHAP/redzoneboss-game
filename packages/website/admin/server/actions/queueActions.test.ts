import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import type { Database } from '@endzone/database/types';
import { beforeEach, describe, expect, it } from 'vitest';

import { approveProspect } from './approveProspect';
import { createProspectLink } from './createProspectLink';
import { discardProspect } from './discardProspect';
import { eraseProspect } from './eraseProspect';
import { markProspectContacted } from './markProspectContacted';
import { saveProspectDraft } from './saveProspectDraft';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { signInForTest } from '@game/server/testing/testSession';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000b641';
const PLAYER = '7a1c2b3a-0000-4000-8000-00000000b642';

describe('the queue actions', () => {
  let db: Database;
  let id: string;

  const everyAction = () => [
    approveProspect({ id }),
    saveProspectDraft({ id, dm: 'Mudado' }),
    discardProspect({ id, reason: 'x' }),
    markProspectContacted({ id }),
    eraseProspect({ id }),
    createProspectLink({ id }),
  ];

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    await signUpForTest(db, PLAYER);
    const [row] = await db
      .insert(partnerProspects)
      .values({
        handle: 'forum-a',
        name: 'Fórum A',
        kind: 'community',
        channel: 'forum',
        dm: 'Oi!',
        score: 3,
        band: 'unknown',
        source: 'paste',
      })
      .returning({ id: partnerProspects.id });
    id = row!.id;
  });

  it.each([
    ['a player', PLAYER],
    ['a visitor', null],
  ])('answer not found to %s and change nothing', async (_who, user) => {
    if (user !== null) signInForTest(user);

    for (const result of await Promise.all(everyAction())) {
      expect(result).toEqual({ ok: false, error: 'not_found' });
    }
    const [row] = await db.select().from(partnerProspects);
    expect(row).toMatchObject({ status: 'new', dm: 'Oi!', name: 'Fórum A', ref: null });
  });

  it('refuse a bad id or an empty reason for an admin, before touching anything', async () => {
    signInForTest(ADMIN);

    expect(await approveProspect({ id: 'nope' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
    expect(await discardProspect({ id, reason: '  ' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
      message: 'Diga o motivo.',
    });
  });

  it('let an admin approve, then mark the prospect as contacted', async () => {
    signInForTest(ADMIN);

    expect(await markProspectContacted({ id })).toMatchObject({ ok: false, error: 'not_allowed' });
    expect(await approveProspect({ id })).toEqual({ ok: true, data: null });
    expect(await markProspectContacted({ id })).toEqual({ ok: true, data: null });
    const [row] = await db.select().from(partnerProspects);
    expect(row?.status).toBe('contacted');
  });

  it('let an admin make the link of an approved prospect, twice', async () => {
    signInForTest(ADMIN);
    await approveProspect({ id });

    const first = await createProspectLink({ id });
    const second = await createProspectLink({ id });

    expect(first).toEqual({ ok: true, data: { ref: 'forum-a' } });
    expect(second).toEqual(first);
    const [row] = await db.select().from(partnerProspects);
    expect(row?.ref).toBe('forum-a');
  });

  it('refuse the link of a prospect that is not approved', async () => {
    signInForTest(ADMIN);

    expect(await createProspectLink({ id })).toEqual({
      ok: false,
      error: 'not_allowed',
      message: 'Só um prospecto aprovado, fora do X, recebe link.',
    });
  });

  it('refuse a bad id for the link', async () => {
    signInForTest(ADMIN);

    expect(await createProspectLink({ id: 'nope' })).toMatchObject({
      ok: false,
      error: 'invalid_input',
    });
  });
});
