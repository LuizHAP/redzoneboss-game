import type { TeamInfo } from '../types';

import { fieldColor } from '@game/lib/teamColor/fieldColor';

const FALLBACK = '#dc2626';

/** The offense in its field color; the defense in white, outlined and numbered in its own. */
export function sketchColors(
  offenseIsHome: boolean,
  homeTeam: TeamInfo | null,
  awayTeam: TeamInfo | null
): { offense: string; defense: string } {
  const offense = offenseIsHome ? homeTeam : awayTeam;
  const defense = offenseIsHome ? awayTeam : homeTeam;
  return {
    offense: offense ? fieldColor(offense.primaryColor, offense.secondaryColor) : FALLBACK,
    defense: defense ? fieldColor(defense.primaryColor, defense.secondaryColor) : '#171717',
  };
}

export function teamName(team: TeamInfo | null): string {
  return team ? `${team.city} ${team.name}` : '';
}
