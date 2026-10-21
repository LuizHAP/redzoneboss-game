import { players } from '@endzone/database/schema/players';
import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import type { DatabaseConnection } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { startSilentPostgres } from '@game/server/testing/silentPostgres';

const createDatabase = vi.fn<(...args: unknown[]) => unknown>(() => ({
  db: { kind: 'pooled' },
  close: vi.fn(),
}));
vi.mock('@endzone/database/createDatabase', () => ({ createDatabase }));

const { getDatabase } = await vi.importActual<typeof import('./database')>('./database');
const realDatabase = await vi.importActual<typeof import('@endzone/database/createDatabase')>(
  '@endzone/database/createDatabase'
);
const store = globalThis as { gameDatabase?: unknown };

afterEach(() => {
  delete store.gameDatabase;
  createDatabase.mockClear();
  vi.unstubAllEnvs();
});

describe("the site's database connection", () => {
  it('opens one pooler connection without prepared statements or pipelining and reuses it', () => {
    vi.stubEnv('DATABASE_URL', 'postgres://pooler.supabase.com:6543/postgres');
    vi.stubEnv('NODE_ENV', 'production');

    expect(getDatabase()).toEqual({ kind: 'pooled' });
    getDatabase();

    expect(createDatabase).toHaveBeenCalledOnce();
    expect(createDatabase).toHaveBeenCalledWith('postgres://pooler.supabase.com:6543/postgres', {
      prepare: false,
      max: 1,
      idle_timeout: 20,
      max_pipeline: 0,
    });
  });

  it('refuses a database on another machine in development', () => {
    vi.stubEnv('DATABASE_URL', 'postgres://db.example.supabase.co:5432/postgres');
    vi.stubEnv('NODE_ENV', 'development');

    expect(() => getDatabase()).toThrow(/points to db\.example\.supabase\.co/);
    expect(createDatabase).not.toHaveBeenCalled();
  });

  it('connects to this machine in development', () => {
    vi.stubEnv('DATABASE_URL', 'postgres://postgres:postgres@127.0.0.1:54422/postgres');
    vi.stubEnv('NODE_ENV', 'development');

    expect(getDatabase()).toEqual({ kind: 'pooled' });
  });

  it('fails without a database address', () => {
    vi.stubEnv('DATABASE_URL', '');

    expect(() => getDatabase()).toThrow(/DATABASE_URL is not set/);
  });

  // The franchise screen with a team chosen hung in production: Supavisor's transaction mode never
  // answers a second query sent before the first one answered.
  it("sends a page's reads made at once one at a time, as the pooler needs", async () => {
    const server = await startSilentPostgres();
    vi.stubEnv('DATABASE_URL', server.url);
    vi.stubEnv('NODE_ENV', 'production');
    createDatabase.mockImplementationOnce((url, options) =>
      realDatabase.createDatabase(url as string, options as object)
    );
    const db = getDatabase();
    let reads: Promise<unknown>[] = [];
    try {
      await db.select({ id: teams.id }).from(teams).where(eq(teams.id, 'warm-up'));
      server.goSilent();

      reads = [
        db
          .select({ id: teams.id })
          .from(teams)
          .orderBy(teams.conference, teams.division, teams.name),
        db
          .select({ id: teams.id, stadium: stadiums.name })
          .from(teams)
          .leftJoin(stadiums, eq(teams.stadiumId, stadiums.id))
          .where(eq(teams.id, 'team-buf'))
          .limit(1),
        db.select({ id: players.id }).from(players).where(eq(players.teamId, 'team-buf')),
      ].map((read) => Promise.resolve(read).catch(() => undefined));
      await vi.waitFor(() => expect(server.queriesWithoutAnswer()).toBeGreaterThan(0));
      await new Promise((resolve) => setTimeout(resolve, 200));

      expect(server.queriesWithoutAnswer()).toBe(1);
    } finally {
      server.failEverything();
      await Promise.all(reads);
      await (store.gameDatabase as DatabaseConnection).close();
      await server.close();
    }
  });
});
