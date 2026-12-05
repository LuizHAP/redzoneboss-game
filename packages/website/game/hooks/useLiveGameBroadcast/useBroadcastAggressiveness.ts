import type { useGameSlices } from './useGameSlices';

import { useAggressivenessChoice } from '@game/hooks/useAggressivenessChoice/useAggressivenessChoice';
import { useLevelNotice } from '@game/hooks/useLevelNotice/useLevelNotice';
import { scoreSituation } from '@game/lib/aggressiveness/scoreSituation';
import type { TeamInfo } from '@game/lib/gamePlay/types';

export function useBroadcastAggressiveness(
  game: ReturnType<typeof useGameSlices>,
  homeTeam: TeamInfo,
  awayTeam: TeamInfo,
  userTeamId: string | null
) {
  const levelNotice = useLevelNotice(game.aggressiveness, game.lastPlayOutcome);

  const userSide: 'home' | 'away' | null =
    userTeamId === homeTeam.id ? 'home' : userTeamId === awayTeam.id ? 'away' : null;
  const aggressivenessChoice = useAggressivenessChoice({
    gameId: game.gameId,
    readSnap: game.heldSnap,
    onAnswer: game.applyAggressiveness,
    userSide,
    current: game.aggressiveness,
    situation: scoreSituation(game.gameState, userSide),
    enabled: userSide !== null && game.ceremonyPhase === 'none' && game.aggressiveness !== null,
  });

  return { levelNotice, userSide, aggressivenessChoice };
}
