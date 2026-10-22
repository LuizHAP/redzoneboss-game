import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { createTestDatabase } from '../testing/testDatabase';

const OWN = '5c1a0000-0000-4000-8000-000000000a01';
const OTHER = '5c1a0000-0000-4000-8000-000000000a02';

describe('the users table through the data API', () => {
  it("lets a signed-in account read its own row and nobody else's", async () => {
    const db = await createTestDatabase();
    for (const id of [OWN, OTHER]) {
      await db.execute(
        sql`insert into auth.users (id, email) values (${id}, ${`${id}@example.test`})`
      );
    }

    const seen = await db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('request.jwt.claim.sub', ${OWN}, true)`);
      await tx.execute(sql`set local role authenticated`);
      return tx.execute(sql`select id from public.users order by id`);
    });

    const { rows } = seen as unknown as { rows: { id: string }[] };
    expect(rows.map((row) => row.id)).toEqual([OWN]);
  });
});
