import type { Database } from '@endzone/database/types';

// The facade is handed a database it must never use: every write of a snap goes through the
// worker's sink, and the handle is only there so the calls that check for one go ahead.
export function inertDatabase(): Database {
  return new Proxy(
    {},
    {
      get(_target, property) {
        if (typeof property === 'symbol' || property === 'then') return undefined;
        throw new Error('The demo has no database');
      },
    }
  ) as Database;
}
