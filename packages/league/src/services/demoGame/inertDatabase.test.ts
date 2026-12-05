import { describe, expect, it } from 'vitest';

import { inertDatabase } from './inertDatabase';

describe('inertDatabase', () => {
  it.each(['insert', 'select', 'update', 'transaction'] as const)(
    'throws when %s is read',
    (member) => {
      const db = inertDatabase();

      expect(() => db[member]).toThrow('The demo has no database');
    }
  );

  it('can sit in a promise chain and be inspected', async () => {
    const db = inertDatabase() as unknown as Record<PropertyKey, unknown>;

    expect(db['then']).toBeUndefined();
    expect(db[Symbol.toPrimitive]).toBeUndefined();
    await expect(Promise.resolve(db)).resolves.toBe(db);
  });
});
