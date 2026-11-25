import { sql } from 'drizzle-orm';
import { beforeAll, describe, expect, it } from 'vitest';

import { expectDatabaseError } from '../testing/expectDatabaseError';
import { createTestDatabase } from '../testing/testDatabase';
import type { Database } from '../types';

async function rowsAs(db: Database, role: string, table: string): Promise<number> {
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql.raw(`set local role ${role}`));
    return tx.execute(sql.raw(`select count(*)::int as n from public.${table}`));
  });
  return (result as unknown as { rows: { n: number }[] }).rows[0]!.n;
}

const insertProspect = (db: Database, handle: string, extra = sql``) =>
  db.execute(
    sql`insert into public.partner_prospects (handle, name, kind, score, band, source)
        values (${handle}, 'Perfil', 'podcast', 4, '1k-10k', 'paste') ${extra}`
  );

describe('the partner prospects through the data API', () => {
  let db: Database;

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false, referenceData: false });
    await insertProspect(db, 'exemplo');
    await db.execute(
      sql`insert into public.partner_prospect_status_changes (prospect_id, status)
          select id, 'new' from public.partner_prospects`
    );
  });

  it.each(['anon', 'authenticated'])('shows %s no prospect and no status change', async (role) => {
    expect(await rowsAs(db, role, 'partner_prospects')).toBe(0);
    expect(await rowsAs(db, role, 'partner_prospect_status_changes')).toBe(0);
  });

  it.each([
    ['Com_Maiuscula', /partner_prospects_handle_format/],
    ['handle_longo_demais', /partner_prospects_handle_format/],
  ])('refuses the handle %s', async (handle, error) => {
    await expectDatabaseError(insertProspect(db, handle), error);
  });

  it('refuses a second prospect with the same handle', async () => {
    await expectDatabaseError(insertProspect(db, 'exemplo'), /partner_prospects_handle_unique/);
  });

  it('refuses a status, a score or a link outside the rules', async () => {
    await expectDatabaseError(
      db.execute(sql`update public.partner_prospects set status = 'ghosted'`),
      /partner_prospects_status_check/
    );
    await expectDatabaseError(
      db.execute(sql`update public.partner_prospects set score = 6`),
      /partner_prospects_score_range/
    );
    await expectDatabaseError(
      db.execute(sql`update public.partner_prospects set ref = 'Com Espaço'`),
      /partner_prospects_ref_format/
    );
  });
});

describe('the prospects found outside X', () => {
  let db: Database;

  const insertElsewhere = (handle: string, urlKey: string | null, channel = 'discord') =>
    db.execute(
      sql`insert into public.partner_prospects
            (handle, name, kind, score, band, source, channel, url_key, status)
          values (${handle}, 'Comunidade', 'community', 4, 'unknown', 'paste', ${channel},
            ${urlKey}, 'new')`
    );

  beforeAll(async () => {
    db = await createTestDatabase({ seed: false, referenceData: false });
  });

  it('is on X by default, so the bot keeps working unchanged', async () => {
    await db.execute(
      sql`insert into public.partner_prospects (handle, name, kind, score, band, source)
          values ('conta_x', 'Conta', 'creator', 3, '0-1k', 'bot')`
    );
    const result = await db.execute(
      sql`select channel from public.partner_prospects where handle = 'conta_x'`
    );
    expect((result as unknown as { rows: { channel: string }[] }).rows[0]!.channel).toBe('x');
  });

  it('takes a slug as the handle off X, but only the X format on X', async () => {
    await insertElsewhere('discord-gm-games', 'discord.com/servers/gm-games');
    await expectDatabaseError(
      insertElsewhere('com-hifen', null, 'x'),
      /partner_prospects_handle_format/
    );
    await expectDatabaseError(
      insertElsewhere('Com Espaco', null),
      /partner_prospects_handle_format/
    );
  });

  it('refuses a second prospect with the same link key', async () => {
    await expectDatabaseError(
      insertElsewhere('discord-outro', 'discord.com/servers/gm-games'),
      /partner_prospects_url_key_unique/
    );
  });

  it('allows many prospects with no link key', async () => {
    await insertElsewhere('forum-a', null, 'forum');
    await insertElsewhere('forum-b', null, 'forum');
  });

  it('refuses a channel or language outside the rules', async () => {
    await expectDatabaseError(insertElsewhere('tg-a', null, 'telegram'), /channel_check/);
    await expectDatabaseError(
      db.execute(sql`update public.partner_prospects set language = 'fr'`),
      /partner_prospects_language_check/
    );
  });

  it('accepts the new statuses and no stranger', async () => {
    await db.execute(sql`update public.partner_prospects set status = 'approved'`);
    await expectDatabaseError(
      db.execute(sql`update public.partner_prospects set status = 'sent'`),
      /partner_prospects_status_check/
    );
  });

  it('keeps the contact history, hidden from the data API and removed with the prospect', async () => {
    await db.execute(
      sql`insert into public.partner_prospect_contacts (prospect_id, channel, message)
          select id, channel, 'Oi!' from public.partner_prospects where handle = 'discord-gm-games'`
    );
    expect(await rowsAs(db, 'anon', 'partner_prospect_contacts')).toBe(0);
    expect(await rowsAs(db, 'authenticated', 'partner_prospect_contacts')).toBe(0);
    await db.execute(sql`delete from public.partner_prospects where handle = 'discord-gm-games'`);
    expect(await rowsAs(db, 'postgres', 'partner_prospect_contacts')).toBe(0);
  });
});
