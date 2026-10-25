import { PGlite } from '@electric-sql/pglite';
import { count, eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createTestDatabase } from './testDatabase';
import { players, teams } from '../schema/schema';

describe('createTestDatabase', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('applies no migration for a database after the first one', async () => {
    await createTestDatabase();
    const exec = vi.spyOn(PGlite.prototype, 'exec');

    await createTestDatabase();

    expect(exec).not.toHaveBeenCalled();
  });

  it("starts every database from the migrations' data, not from the previous one's writes", async () => {
    const first = await createTestDatabase();
    await first.update(teams).set({ name: 'Renamed' });
    await first.delete(players);

    const second = await createTestDatabase();

    expect(await second.select().from(teams).where(eq(teams.name, 'Renamed'))).toEqual([]);
    const [row] = await second.select({ total: count() }).from(players);
    expect(row?.total).toBeGreaterThan(0);
  });
});
