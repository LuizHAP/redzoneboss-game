import { createTestDatabase } from '@endzone/database/testing/testDatabase';
import { GROUP_CODE_ALPHABET, GROUP_CODE_LENGTH } from '@endzone/shared/constants/groups';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { newGroupCode } from './newGroupCode';
import { accountForTest } from '../../../testing/accountForTest';

describe('newGroupCode', () => {
  it('draws 8 characters of the alphabet, none of the look-alikes', () => {
    const codes = Array.from({ length: 1000 }, () => newGroupCode());

    for (const code of codes) {
      expect(code).toHaveLength(GROUP_CODE_LENGTH);
      expect([...code].every((symbol) => GROUP_CODE_ALPHABET.includes(symbol))).toBe(true);
      expect(code).not.toMatch(/[0O1IL]/);
    }
    expect(new Set(codes).size).toBeGreaterThan(1);
  });

  it("passes the table's check and the check states the same alphabet", async () => {
    const db = await createTestDatabase();
    const owner = await accountForTest(db, '6a1a0000-0000-4000-8000-000000000e01');

    for (let index = 0; index < 200; index += 1) {
      await db.execute(
        sql`insert into groups (name, code, owner_id) values ('Os Amigos', ${newGroupCode()}, ${owner})
            on conflict do nothing`
      );
    }
    const definition = (await db.execute(
      sql`select pg_get_constraintdef(oid) as definition from pg_constraint
          where conname = 'groups_code_check'`
    )) as { rows: { definition: string }[] };

    const inserted = (await db.execute(sql`select count(*)::int as total from groups`)) as {
      rows: { total: number }[];
    };
    expect(inserted.rows[0]!.total).toBeGreaterThan(150);
    expect(definition.rows[0]!.definition).toContain(GROUP_CODE_ALPHABET);
  });
});
