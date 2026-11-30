import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import { assignProspectRef } from './assignProspectRef';

import { listProspects } from '@admin/server/data/listProspects';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

type Status = typeof partnerProspects.$inferInsert.status;
type Channel = typeof partnerProspects.$inferInsert.channel;

async function addProspect(
  db: Database,
  over: { handle: string; status?: Status; channel?: Channel; ref?: string }
) {
  const [row] = await db
    .insert(partnerProspects)
    .values({
      name: over.handle,
      kind: 'community',
      channel: 'reddit',
      status: 'approved',
      score: 3,
      band: 'unknown',
      source: 'paste',
      ...over,
    })
    .returning({ id: partnerProspects.id });
  return row!.id;
}

async function refOf(db: Database, id: string) {
  const [row] = await db.select().from(partnerProspects).where(eq(partnerProspects.id, id));
  return row?.ref ?? null;
}

async function signUpThrough(db: Database, email: string, source: string) {
  await db.execute(
    sql`insert into public.newsletter_signups (email, name, language, source)
        values (${email}, 'Fã', 'pt-BR', ${source})`
  );
}

describe('assignProspectRef', () => {
  let db: Database;

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
  });

  it('stores a ref made from the handle on an approved prospect off X', async () => {
    const id = await addProspect(db, { handle: 'reddit-r_football_gm' });

    expect(await assignProspectRef(db, { id })).toEqual({ ok: true, ref: 'reddit-r-football-gm' });
    expect(await refOf(db, id)).toBe('reddit-r-football-gm');
  });

  it('keeps the ref when asked again', async () => {
    const id = await addProspect(db, { handle: 'forum-a' });
    await assignProspectRef(db, { id });
    await db.execute(sql`update partner_prospects set handle = 'forum-b' where id = ${id}`);

    expect(await assignProspectRef(db, { id })).toEqual({ ok: true, ref: 'forum-a' });
    expect(await refOf(db, id)).toBe('forum-a');
  });

  it('keeps the ref another request stored in the meantime', async () => {
    const id = await addProspect(db, { handle: 'forum-a' });
    const racing = async () => {
      await db.execute(sql`update partner_prospects set ref = 'raced-ref' where id = ${id}`);
      return new Set<string>();
    };

    expect(await assignProspectRef(db, { id }, racing)).toEqual({ ok: true, ref: 'raced-ref' });
    expect(await refOf(db, id)).toBe('raced-ref');
  });

  it('gives two requests at once the same ref', async () => {
    const id = await addProspect(db, { handle: 'forum-a' });

    const [first, second] = await Promise.all([
      assignProspectRef(db, { id }),
      assignProspectRef(db, { id }),
    ]);

    expect(first).toEqual({ ok: true, ref: 'forum-a' });
    expect(second).toEqual(first);
    expect(await refOf(db, id)).toBe('forum-a');
  });

  it.each(['new', 'qualified', 'declined', 'contacted', 'do_not_contact'] as const)(
    'refuses a prospect that is not approved (%s)',
    async (status) => {
      const id = await addProspect(db, { handle: 'forum-a', status });

      expect(await assignProspectRef(db, { id })).toEqual({ ok: false, error: 'not_allowed' });
      expect(await refOf(db, id)).toBeNull();
    }
  );

  it('refuses a prospect on X', async () => {
    const id = await addProspect(db, { handle: 'marcus', channel: 'x' });

    expect(await assignProspectRef(db, { id })).toEqual({ ok: false, error: 'not_allowed' });
    expect(await refOf(db, id)).toBeNull();
  });

  it('answers not found for an unknown id', async () => {
    expect(await assignProspectRef(db, { id: '7a1c2b3a-0000-4000-8000-00000000c001' })).toEqual({
      ok: false,
      error: 'not_found',
    });
  });

  it('does not reuse a ref another prospect holds', async () => {
    await addProspect(db, { handle: 'other-a', ref: 'forum-a' });
    const id = await addProspect(db, { handle: 'forum-a' });

    expect(await assignProspectRef(db, { id })).toEqual({ ok: true, ref: 'forum-a-2' });
  });

  it('does not reuse a source the sign-ups already carry', async () => {
    await signUpThrough(db, 'a@example.com', 'instagram');
    await signUpThrough(db, 'b@example.com', 'reddit-gm');
    const instagram = await addProspect(db, { handle: 'instagram', channel: 'other' });
    const redditGm = await addProspect(db, { handle: 'reddit-gm' });

    expect(await assignProspectRef(db, { id: instagram })).toEqual({
      ok: true,
      ref: 'instagram-2',
    });
    expect(await assignProspectRef(db, { id: redditGm })).toEqual({
      ok: true,
      ref: 'reddit-gm-2',
    });
  });

  it.each(['website', 'instagram'])('does not reuse the reserved source %s', async (handle) => {
    const id = await addProspect(db, { handle, channel: 'other' });

    expect(await assignProspectRef(db, { id })).toEqual({ ok: true, ref: `${handle}-2` });
  });

  it('tries again when another prospect took the ref first', async () => {
    const id = await addProspect(db, { handle: 'forum-a' });
    let reads = 0;
    const staleThenFresh = async () => {
      reads += 1;
      if (reads === 1) {
        await addProspect(db, { handle: 'rival', ref: 'forum-a' });
        return new Set<string>();
      }
      return new Set(['forum-a']);
    };

    expect(await assignProspectRef(db, { id }, staleThenFresh)).toEqual({
      ok: true,
      ref: 'forum-a-2',
    });
    expect(reads).toBe(2);
  });

  it('counts a sign-up through the link under the prospect', async () => {
    const id = await addProspect(db, { handle: 'forum-a' });
    const outcome = await assignProspectRef(db, { id });
    await signUpThrough(db, 'fan@example.com', outcome.ok ? outcome.ref : '');

    const rows = await listProspects(db);

    expect(rows.find((row) => row.id === id)?.signups).toBe(1);
  });
});
