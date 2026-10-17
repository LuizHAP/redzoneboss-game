import { afterEach, describe, expect, it, vi } from 'vitest';

const createDatabase = vi.fn(() => ({ db: { kind: 'pooled' }, close: vi.fn() }));
vi.mock('@endzone/database/createDatabase', () => ({ createDatabase }));

const { getDatabase } = await vi.importActual<typeof import('./database')>('./database');
const store = globalThis as { gameDatabase?: unknown };

afterEach(() => {
  delete store.gameDatabase;
  createDatabase.mockClear();
  vi.unstubAllEnvs();
});

describe("the site's database connection", () => {
  it('opens one pooler connection without prepared statements and reuses it', () => {
    vi.stubEnv('DATABASE_URL', 'postgres://pooler.supabase.com:6543/postgres');
    vi.stubEnv('NODE_ENV', 'production');

    expect(getDatabase()).toEqual({ kind: 'pooled' });
    getDatabase();

    expect(createDatabase).toHaveBeenCalledOnce();
    expect(createDatabase).toHaveBeenCalledWith('postgres://pooler.supabase.com:6543/postgres', {
      prepare: false,
      max: 1,
      idle_timeout: 20,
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
});
