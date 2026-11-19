import { expect } from 'vitest';

// drizzle-orm wraps a driver error in a DrizzleQueryError ("Failed query: ...") and keeps the
// Postgres error, with the constraint or trigger message, in `cause`. Read the cause first.
function postgresMessage(error: Error): string {
  return error.cause instanceof Error ? error.cause.message : error.message;
}

export async function expectDatabaseError(
  query: PromiseLike<unknown>,
  pattern: RegExp
): Promise<void> {
  const error = await Promise.resolve(query).then(
    () => undefined,
    (rejection: unknown) => rejection
  );

  expect(error, 'the query should have been refused').toBeInstanceOf(Error);
  expect(postgresMessage(error as Error)).toMatch(pattern);
}
