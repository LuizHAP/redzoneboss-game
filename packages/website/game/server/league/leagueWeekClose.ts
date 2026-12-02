import 'server-only';

import { simulateGameQuick } from '@endzone/league/services/instantGame/simulateInstantGame';
import type { LeagueCloseDeps } from '@endzone/league/services/leagues/types';

import { getDatabase } from '@game/server/db/database';
import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';

export function leagueCloseDeps(): LeagueCloseDeps {
  const facade = liveGameFacade();
  return {
    weekPlayer: facade.weekGamePlayer,
    finishLiveGame: async (gameId) => {
      await facade.finishLiveGame(gameId);
    },
    simulateQuick: async (gameId) => {
      await simulateGameQuick(getDatabase(), gameId);
    },
  };
}
