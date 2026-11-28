export const MAX_ATTEMPTS_PER_GAME = 40;
export const ATTEMPTS_PER_CALL = 10;
// No attempt starts once a call has run this long, so a call stays well under the function limit.
export const ATTEMPT_TIME_BUDGET_MS = 60_000;
