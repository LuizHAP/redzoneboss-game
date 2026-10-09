import type { HubGame, HubGameSide } from '@endzone/shared/types/hub';

export interface MatchupSides {
  own: HubGameSide;
  opponent: HubGameSide;
  isHome: boolean;
}

export function matchupSides(game: HubGame, teamId: string): MatchupSides {
  const isHome = game.home.team.id === teamId;
  return isHome
    ? { own: game.home, opponent: game.away, isHome }
    : { own: game.away, opponent: game.home, isHome };
}
