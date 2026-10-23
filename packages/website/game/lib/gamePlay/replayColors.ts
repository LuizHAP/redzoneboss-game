import type { TeamSide } from './replayTypes';
import type { TeamInfo } from './types';

import { fieldColor } from '@game/lib/teamColor/fieldColor';

const NEUTRAL = '#0f0505';

/** Each side's team, its color, and the color it draws in on the grass, which may be its second. */
export function replayColorsOf(homeTeam: TeamInfo | null, awayTeam: TeamInfo | null) {
  const teamOf = (team: TeamSide | null) =>
    team === 'home' ? homeTeam : team === 'away' ? awayTeam : null;
  const colorOf = (team: TeamSide | null) =>
    team === null ? NEUTRAL : (teamOf(team)?.primaryColor ?? '#ffffff');
  const fieldColorOf = (team: TeamSide | null) => {
    const info = teamOf(team);
    return info ? fieldColor(info.primaryColor, info.secondaryColor) : colorOf(team);
  };
  return { teamOf, colorOf, fieldColorOf };
}
