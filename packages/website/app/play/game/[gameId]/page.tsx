import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { gamePaths } from '@game/navigation/gamePaths';
import { LiveGameScreen } from '@game/screens/liveGameScreen/liveGameScreen';
import { getGamePage } from '@game/server/data/games/getGamePage';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

export default async function LiveGamePage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  const player = await requireTeamPlayer(gamePaths.game(gameId));
  const page = await getGamePage(player, gameId);
  if (page === null) {
    notFound();
  }
  return (
    <Suspense>
      <LiveGameScreen gameId={gameId} {...page} />
    </Suspense>
  );
}
