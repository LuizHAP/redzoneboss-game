import { players } from '@endzone/database/schema/players';
import { stadiums } from '@endzone/database/schema/stadiums';
import { teams } from '@endzone/database/schema/teams';
import type { DatabaseConnection } from '@endzone/database/types';
import { eq } from 'drizzle-orm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { queryCountLogger } from '@game/server/telemetry/queryCount';
import { startSilentPostgres } from '@game/server/testing/silentPostgres';

const createPoolerDatabase = vi.fn<(...args: unknown[]) => unknown>(() => ({
  db: { kind: 'pooled' },
  pool: { kind: 'pool' },
  close: vi.fn(),
}));
vi.mock('@endzone/database/createPoolerDatabase', () => ({ createPoolerDatabase }));
const attachDatabasePool = vi.fn();
vi.mock('@vercel/functions', () => ({ attachDatabasePool }));

const { getDatabase } = await vi.importActual<typeof import('./database')>('./database');
const realDatabase = await vi.importActual<typeof import('@endzone/database/createPoolerDatabase')>(
  '@endzone/database/createPoolerDatabase'
);
const store = globalThis as { gameDatabase?: unknown };

afterEach(() => {
  delete store.gameDatabase;
  createPoolerDatabase.mockClear();
  attachDatabasePool.mockClear();
  vi.unstubAllEnvs();
});

describe("the site's database connection", () => {
  it("opens one pool for the instance, hands it to Vercel's idle handling and reuses it", () => {
    vi.stubEnv('DATABASE_URL', 'postgres://pooler.supabase.com:6543/postgres');
    vi.stubEnv('NODE_ENV', 'production');

    expect(getDatabase()).toEqual({ kind: 'pooled' });
    getDatabase();

    expect(createPoolerDatabase).toHaveBeenCalledOnce();
    expect(createPoolerDatabase).toHaveBeenCalledWith(
      'postgres://pooler.supabase.com:6543/postgres',
      { max: 5, logger: queryCountLogger }
    );
    expect(attachDatabasePool).toHaveBeenCalledWith({ kind: 'pool' });
  });

  it('refuses a database on another machine in development', () => {
    vi.stubEnv('DATABASE_URL', 'postgres://db.example.supabase.co:5432/postgres');
    vi.stubEnv('NODE_ENV', 'development');

    expect(() => getDatabase()).toThrow(/points to db\.example\.supabase\.co/);
    expect(createPoolerDatabase).not.toHaveBeenCalled();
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
  it("sends a page's reads made at once one at a time on each connection, as the pooler needs", async () => {
    const server = await startSilentPostgres();
    const db = openGameDatabaseOn(server.url);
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

      expect(server.mostWithoutAnswerOnOneConnection()).toBe(1);
    } finally {
      server.failEverything();
      await Promise.all(reads);
      await (store.gameDatabase as DatabaseConnection).close();
      await server.close();
    }
  });

  // Every live snap failed in production once the connection stopped pipelining: postgres.js
  // reserved the transaction's connection only when it could pipeline.
  it('runs a transaction, then still sends one query at a time', async () => {
    const server = await startSilentPostgres();
    const db = openGameDatabaseOn(server.url);
    let reads: Promise<unknown>[] = [];
    try {
      const saved = await db.transaction(async (tx) => {
        await tx.select({ id: teams.id }).from(teams);
        await tx.select({ id: teams.id }).from(teams).where(eq(teams.id, 'team-buf'));
        return 'saved';
      });
      expect(saved).toBe('saved');
      server.goSilent();

      reads = [
        db.select({ id: teams.id }).from(teams),
        db.select({ id: teams.id }).from(teams),
      ].map((read) => Promise.resolve(read).catch(() => undefined));
      await vi.waitFor(() => expect(server.queriesWithoutAnswer()).toBeGreaterThan(0));
      await new Promise((resolve) => setTimeout(resolve, 200));

      expect(server.mostWithoutAnswerOnOneConnection()).toBe(1);
    } finally {
      server.failEverything();
      await Promise.all(reads);
      await (store.gameDatabase as DatabaseConnection).close();
      await server.close();
    }
  });

  // The pooler ending a connection once ended the whole function process with ECONNRESET.
  it('fails only the query a dropped connection was running, and the next query works', async () => {
    const server = await startSilentPostgres();
    const db = openGameDatabaseOn(server.url);
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await db.select({ id: teams.id }).from(teams);
      server.dropConnections();
      await new Promise((resolve) => setTimeout(resolve, 100));
      server.goSilent();
      const running = db.select({ id: teams.id }).from(teams);
      const settled = Promise.resolve(running).then(
        () => 'answered',
        () => 'failed'
      );
      await vi.waitFor(() => expect(server.queriesWithoutAnswer()).toBeGreaterThan(0));
      server.dropConnections();

      expect(await settled).toBe('failed');
      expect(errors).toHaveBeenCalledWith(
        '[database] A pooled connection failed:',
        expect.any(String)
      );
    } finally {
      await (store.gameDatabase as DatabaseConnection).close();
      await server.close();
    }
  });

  it('fails only the transaction a dropped connection was holding between two queries', async () => {
    const server = await startSilentPostgres();
    const db = openGameDatabaseOn(server.url);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const transaction = db
        .transaction(async (tx) => {
          await tx.select({ id: teams.id }).from(teams);
          server.dropConnections();
          await new Promise((resolve) => setTimeout(resolve, 100));
          await tx.select({ id: teams.id }).from(teams);
        })
        .then(
          () => 'committed',
          () => 'failed'
        );

      expect(await transaction).toBe('failed');
      await expect(db.select({ id: teams.id }).from(teams)).resolves.toEqual([]);
    } finally {
      await (store.gameDatabase as DatabaseConnection).close();
      await server.close();
    }
  });

  it('opens a new connection after the pooler drops one', async () => {
    const server = await startSilentPostgres();
    const db = openGameDatabaseOn(server.url);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await db.select({ id: teams.id }).from(teams);
      server.dropConnections();
      await new Promise((resolve) => setTimeout(resolve, 100));

      await expect(db.select({ id: teams.id }).from(teams)).resolves.toEqual([]);
    } finally {
      await (store.gameDatabase as DatabaseConnection).close();
      await server.close();
    }
  });
});

function openGameDatabaseOn(url: string) {
  vi.stubEnv('DATABASE_URL', url);
  vi.stubEnv('NODE_ENV', 'production');
  createPoolerDatabase.mockImplementationOnce((databaseUrl, options) =>
    realDatabase.createPoolerDatabase(databaseUrl as string, options as object)
  );
  return getDatabase();
}
