import { determineStarters } from '@endzone/engine/roster/starterSelector';

import type { LineupPlayer } from './types';

function startingPlayers(roster: LineupPlayer[]): LineupPlayer[] {
  const marked = roster.filter((p) => p.isStarter);
  if (marked.length > 0) return marked;

  const { offense, defense, specialTeams } = determineStarters(roster);
  // determineStarters repeats a player in a slot it cannot fill (WR3 is WR1 again), so ids are
  // deduplicated to count each starter once.
  const ids = new Set<string>(
    [...Object.values(offense), ...Object.values(defense), ...Object.values(specialTeams)].filter(
      (id): id is string => typeof id === 'string' && id.length > 0
    )
  );
  return roster.filter((p) => ids.has(p.id));
}

export function lineupStrength(roster: LineupPlayer[]): number {
  const starters = startingPlayers(roster);
  if (starters.length === 0) return 0;
  const total = starters.reduce((sum, p) => sum + p.overallRating, 0);
  return Math.round(total / starters.length);
}
