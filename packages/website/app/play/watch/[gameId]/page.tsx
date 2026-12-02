import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';

import { gamePaths } from '@game/navigation/gamePaths';
import { WatchScreen } from '@game/screens/watchScreen/watchScreen';
import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { getWatchGamePage } from '@game/server/data/games/getWatchGamePage';
import { requireSoloPlayer } from '@game/server/session/requirePlayer';

export default async function WatchGamePage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  const player = await requireSoloPlayer(gamePaths.watch(gameId));
  const page = await getWatchGamePage(player, gameId);
  if (page === 'notStarted') redirect(gamePaths.watchRound);
  if (page === null) notFound();
  const { finishedGame } = page.initialization;
  captureServerEvent(player, 'playoff_watch_opened', {
    view: 'game',
    playoff_round: page.playoffRound,
    game_id: gameId,
    joined: finishedGame === null ? 'in_progress' : 'final',
  });
  return (
    <Suspense>
      {/* Next restores a page visited before with the props it first had; a game opened again
          further on, or finished, mounts afresh. */}
      <WatchScreen
        key={`${gameId}:${page.initialization.liveGame?.nextSnap ?? 'final'}`}
        gameId={gameId}
        {...page}
      />
    </Suspense>
  );
}
