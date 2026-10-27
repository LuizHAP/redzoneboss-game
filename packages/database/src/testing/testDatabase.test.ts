import { PGlite } from '@electric-sql/pglite';
import { count, eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createTestDatabase, snapshotTestDatabase } from './testDatabase';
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

  it('starts another database from a snapshot of one, as it stood then', async () => {
    const first = await createTestDatabase();
    await first.update(teams).set({ name: 'Snapshot' }).where(eq(teams.id, 'team-gb'));
    const snapshot = await snapshotTestDatabase();
    await first.update(teams).set({ name: 'Later' }).where(eq(teams.id, 'team-gb'));

    const copy = await createTestDatabase({ from: snapshot });

    const [team] = await copy.select().from(teams).where(eq(teams.id, 'team-gb'));
    expect(team?.name).toBe('Snapshot');
  });
});
