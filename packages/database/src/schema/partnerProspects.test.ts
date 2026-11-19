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
