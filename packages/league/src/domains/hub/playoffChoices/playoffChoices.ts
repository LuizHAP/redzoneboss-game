import type { HubGame, HubPlayoffChoices } from '@endzone/shared/types/hub';

import type { PlayoffChoicesInput } from './types';

const OUT: HubPlayoffChoices = { simulateRest: true, watch: true };
const RESTING: HubPlayoffChoices = { simulateRest: false, watch: true };

function lost(game: HubGame, teamId: string): boolean {
  const [own, other] =
    game.home.team.id === teamId ? [game.home, game.away] : [game.away, game.home];
  return own.score < other.score;
}

// The finish is only recorded when the round closes, so the card that shows the loss reads it from
// the game.
export function playoffChoicesOf({
  season,
  teamId,
  game,
  playoff,
}: PlayoffChoicesInput): HubPlayoffChoices | null {
  if (season.status !== 'playoffs') return null;
  if (game !== null) {
    return game.status === 'completed' && lost(game, teamId) ? OUT : null;
  }
  if (playoff.seed === null || playoff.finish !== null) return OUT;
  return RESTING;
}
