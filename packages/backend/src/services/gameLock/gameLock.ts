const tails = new Map<string, Promise<void>>();

/**
 * Runs `fn` after every earlier call for the same game has finished, so two plays of one game
 * never read and write its state at the same time. Not reentrant: `fn` must not lock its own game.
 */
export function withGameLock<T>(gameId: string, fn: () => Promise<T>): Promise<T> {
  const previous = tails.get(gameId) ?? Promise.resolve();
  const run = previous.then(fn);
  const tail = run.then(
    () => undefined,
    () => undefined
  );
  tails.set(gameId, tail);
  void tail.then(() => {
    if (tails.get(gameId) === tail) tails.delete(gameId);
  });
  return run;
}
