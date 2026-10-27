// The live engine plays a watched game through the watch actions, which only reveal the plays the
// round already decided; a watch screen marks its game while it is open.
const watched = new Set<string>();

/** Marks a game as watched, and answers the call that unmarks it. */
export function watchGame(gameId: string): () => void {
  watched.add(gameId);
  return () => watched.delete(gameId);
}

export function isWatched(gameId: string): boolean {
  return watched.has(gameId);
}
