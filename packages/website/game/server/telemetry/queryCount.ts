import 'server-only';

import { AsyncLocalStorage } from 'node:async_hooks';

import type { Logger } from 'drizzle-orm/logger';

export interface QueryCount {
  queries: number;
}

const requests = new AsyncLocalStorage<QueryCount>();

// Counts the queries of the request that runs them, for the action's timing line.
export const queryCountLogger: Logger = {
  logQuery: () => {
    const count = requests.getStore();
    if (count !== undefined) count.queries += 1;
  },
};

export function countQueries<T>(count: QueryCount, run: () => Promise<T>): Promise<T> {
  return requests.run(count, run);
}
