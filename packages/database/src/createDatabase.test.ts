import { describe, expect, it, vi } from 'vitest';

const end = vi.fn(() => Promise.resolve());
const postgres = vi.fn(() => ({ end }));
vi.mock('postgres', () => ({ default: postgres }));
vi.mock('drizzle-orm/postgres-js', () => ({ drizzle: vi.fn(() => ({ kind: 'drizzle' })) }));

const { createDatabase } = await import('./createDatabase');

describe('createDatabase', () => {
  it('opens postgres-js with the caller options over the defaults and closes it', async () => {
    const connection = createDatabase('postgres://localhost:54422/postgres', {
      max: 1,
      prepare: false,
      connect_timeout: 10,
    });

    expect(postgres).toHaveBeenCalledWith('postgres://localhost:54422/postgres', {
      connect_timeout: 10,
      onnotice: expect.any(Function),
      max: 1,
      prepare: false,
    });
    expect(connection.db).toEqual({ kind: 'drizzle' });
    await connection.close();
    expect(end).toHaveBeenCalledOnce();
  });
});
