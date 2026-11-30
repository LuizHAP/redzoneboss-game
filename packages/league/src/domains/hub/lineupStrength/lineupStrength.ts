import { determineStarters } from '@endzone/engine/roster/starterSelector';

import type { LineupPlayer } from './types';

// A hurt player never counts. When one of the marked starters is hurt, the starters are chosen
// again from the healthy players.
function startingPlayers(all: LineupPlayer[]): LineupPlayer[] {
  const roster = all.filter((p) => p.injured !== true);
  const marked = roster.filter((p) => p.isStarter);
  const markedHurt = all.some((p) => p.injured === true && p.isStarter);
  if (marked.length > 0 && !markedHurt) return marked;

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
