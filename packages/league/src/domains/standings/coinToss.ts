// The NFL's last tiebreaker. Hashed so a season always tosses the same way for the same team.
export function coinToss(seasonId: string, teamId: string): number {
  let hash = 0x811c9dc5;
  for (const char of `${seasonId}:${teamId}`) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash;
}
