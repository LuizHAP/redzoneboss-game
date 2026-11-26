import { partnerProspectContacts } from '@endzone/database/schema/partnerProspectContacts';
import { partnerProspects } from '@endzone/database/schema/partnerProspects';
import { partnerProspectStatusChanges } from '@endzone/database/schema/partnerProspectStatusChanges';
import type { Database } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  approveProspect,
  discardProspect,
  eraseProspect,
  markProspectContacted,
  saveProspectDraft,
} from './queueChanges';

import { adminForTest } from '@admin/server/testing/adminForTest';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';

const ADMIN = '7a1c2b3a-0000-4000-8000-00000000b631';
const MISSING = '7a1c2b3a-0000-4000-8000-00000000b6ff';

describe('the weekly queue changes', () => {
  let db: Database;
  let id: string;

  const prospect = async () =>
    (await db.select().from(partnerProspects).where(eq(partnerProspects.id, id)))[0]!;
  const as = { id: '', adminId: ADMIN };

  beforeEach(async () => {
    db = await openServerTestDatabase({ seed: false });
    await adminForTest(db, ADMIN);
    const [row] = await db
      .insert(partnerProspects)
      .values({
        handle: 'discord-gm-games',
        name: 'GM Games',
        kind: 'community',
        channel: 'discord',
        url: 'https://discord.com/servers/gm-games',
        urlKey: 'discord.com/servers/gm-games',
        sourceUrl: 'https://example.com/fonte',
        why: 'Sims de GM',
        notes: 'Pedir a um mod',
        dm: 'Oi!',
        ref: 'gm-games',
        score: 5,
        band: 'unknown',
        source: 'paste',
      })
      .returning({ id: partnerProspects.id });
    id = row!.id;
    as.id = id;
  });

  it('approves a new prospect once, with its history, and refuses to approve it again', async () => {
    expect(await approveProspect(db, as)).toEqual({ ok: true });
    expect((await prospect()).status).toBe('approved');
    expect(await db.select().from(partnerProspectStatusChanges)).toMatchObject([
      { status: 'approved', source: 'admin', changedBy: ADMIN },
    ]);

    expect(await approveProspect(db, as)).toEqual({ ok: false, error: 'not_allowed' });
    expect(await approveProspect(db, { id: MISSING, adminId: ADMIN })).toEqual({
      ok: false,
      error: 'not_found',
    });
  });

  it('saves the message, empty text meaning none', async () => {
    expect(await saveProspectDraft(db, { id, dm: '  Novo texto  ' })).toEqual({ ok: true });
    expect((await prospect()).dm).toBe('Novo texto');
    await saveProspectDraft(db, { id, dm: '   ' });
    expect((await prospect()).dm).toBeNull();
    expect(await saveProspectDraft(db, { id: MISSING, dm: 'x' })).toEqual({
      ok: false,
      error: 'not_found',
    });
  });

  it('marks as contacted only after approval, with the history, the date and the status', async () => {
    expect(await markProspectContacted(db, as)).toEqual({ ok: false, error: 'not_allowed' });
    expect(await db.select().from(partnerProspectContacts)).toEqual([]);

    await approveProspect(db, as);
    expect(await markProspectContacted(db, as)).toEqual({ ok: true });

    const after = await prospect();
    expect(after.status).toBe('contacted');
    expect(after.lastContactAt).toBeInstanceOf(Date);
    expect(await db.select().from(partnerProspectContacts)).toMatchObject([
      { prospectId: id, channel: 'discord', message: 'Oi!', markedBy: ADMIN },
    ]);
  });

  it('discards with the reason in the history, and nothing is contacted', async () => {
    expect(await discardProspect(db, { ...as, reason: 'Regras proíbem divulgação' })).toEqual({
      ok: true,
    });

    expect((await prospect()).status).toBe('declined');
    expect(await db.select().from(partnerProspectStatusChanges)).toMatchObject([
      { status: 'declined', note: 'Descartado: Regras proíbem divulgação' },
    ]);
    expect(await db.select().from(partnerProspectContacts)).toEqual([]);
  });

  it('erases the personal data on request and keeps only the do-not-contact record', async () => {
    await approveProspect(db, as);
    await markProspectContacted(db, as);

    expect(await eraseProspect(db, as)).toEqual({ ok: true });

    const after = await prospect();
    expect(after).toMatchObject({
      handle: 'discord-gm-games',
      urlKey: 'discord.com/servers/gm-games',
      status: 'do_not_contact',
      name: 'discord-gm-games',
      url: null,
      sourceUrl: null,
      why: null,
      notes: null,
      dm: null,
      ref: null,
    });
    expect(await db.select().from(partnerProspectContacts)).toMatchObject([
      { message: null, markedBy: null },
    ]);
    expect(
      (await db.select().from(partnerProspectStatusChanges)).every(
        ({ changedBy }) => changedBy === null || changedBy === ADMIN
      )
    ).toBe(true);
  });

  it('never brings a do-not-contact prospect back to contact', async () => {
    await eraseProspect(db, as);

    expect(await approveProspect(db, as)).toEqual({ ok: false, error: 'not_allowed' });
    expect(await markProspectContacted(db, as)).toEqual({ ok: false, error: 'not_allowed' });
    expect(await discardProspect(db, { ...as, reason: 'x' })).toEqual({
      ok: false,
      error: 'not_allowed',
    });
  });
});
