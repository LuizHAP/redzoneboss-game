import { findFreePort } from '@endzone/shared/utils/freePort';

const DEFAULT_PORT = 3001;

// PORT (from `yarn dev` or the .env) and the port saved by the last run are where the search
// starts, not a demand: another app on that port moves the backend to the next free one.
export function pickServerPort(envPort: string | undefined, savedPort: number | null) {
  const requested = Number.parseInt(envPort ?? '', 10);
  return findFreePort(requested > 0 ? requested : (savedPort ?? DEFAULT_PORT));
}
