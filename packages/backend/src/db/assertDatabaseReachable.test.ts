import { afterEach, describe, expect, it } from 'vitest';

import { assertDatabaseReachable } from './assertDatabaseReachable';
import { closeDatabase, initDatabase } from './connection';

describe('assertDatabaseReachable', () => {
  afterEach(async () => {
    await closeDatabase();
  });

  it('says which database it cannot reach and how to start it, instead of hanging', async () => {
    // Port 9 (discard) refuses connections on a developer machine.
    const url = 'postgresql://postgres:postgres@127.0.0.1:9/postgres';
    const db = initDatabase({ url });

    await expect(assertDatabaseReachable(db, url)).rejects.toThrow(
      'Cannot reach the database at 127.0.0.1:9. Start it with yarn db:start.'
    );
  });
});
