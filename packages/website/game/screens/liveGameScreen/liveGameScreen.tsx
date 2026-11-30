'use client';

/**
 * Live Game Route
 *
 * Displays the live game broadcast UI for a specific game.
 */

import * as React from 'react';

import { LiveGameBroadcast } from '@game/components/liveGameUi/liveGameBroadcast';
import { gamePaths } from '@game/navigation/gamePaths';
import type { GamePage } from '@game/server/data/games/types';

interface LiveGameScreenProps extends GamePage {
  gameId: string;
}

export function LiveGameScreen(props: LiveGameScreenProps) {
  // A refresh of the page (the week's advance after the game) hands new objects; the game would
  // start over on them, so it keeps the ones it opened with.
  const [page] = React.useState(props);

  return (
    <LiveGameBroadcast
      gameId={page.gameId}
      homeTeam={page.homeTeam}
      awayTeam={page.awayTeam}
      stadium={page.stadium}
      userTeamId={page.userTeamId}
      initialization={page.initialization}
      guidedGame={page.guidedGame}
      backUrl={gamePaths.schedule}
    />
  );
}
