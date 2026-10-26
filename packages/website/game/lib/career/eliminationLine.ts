import { ROUND_NAMES } from '@endzone/shared/constants/roundNames';
import type { HubGame, HubTeam } from '@endzone/shared/types/hub';

import { matchupSides } from './matchupSides';

export function eliminationLine(team: HubTeam, lastGame: HubGame | null): string {
  if (lastGame?.playoffRound == null) return `${team.city} is out of the playoffs.`;
  const { own, opponent } = matchupSides(lastGame, team.id);
  return `${team.city} lost ${own.score}-${opponent.score} to the ${opponent.team.name} in the ${ROUND_NAMES[lastGame.playoffRound]}.`;
}
