// FNV-1a, so a game draws the same numbers on every server and after every restart.
export function seedFromGameId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function seedOf(gameId: string, snap: number, variation = 0): number {
  return seedFromGameId(variation === 0 ? `${gameId}#${snap}` : `${gameId}#${snap}~${variation}`);
}
