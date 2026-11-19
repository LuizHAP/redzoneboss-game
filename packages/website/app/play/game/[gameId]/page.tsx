import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';

import { gamePaths } from '@game/navigation/gamePaths';
import { LiveGameScreen } from '@game/screens/liveGameScreen/liveGameScreen';
import { getDraftBlock } from '@game/server/data/draft/getDraftBlock';
import { getGamePage } from '@game/server/data/games/getGamePage';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

export default async function LiveGamePage({ params }: { params: Promise<{ gameId: string }> }) {
  const { gameId } = await params;
  const player = await requireTeamPlayer(gamePaths.game(gameId));
  const [page, draft] = await Promise.all([getGamePage(player, gameId), getDraftBlock(player)]);
  if (draft !== null && draft.state !== 'complete') {
    redirect(gamePaths.draft);
  }
  if (page === null) {
    notFound();
  }
  return (
    <Suspense>
      <LiveGameScreen gameId={gameId} {...page} />
    </Suspense>
  );
}
