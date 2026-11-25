import { notFound } from 'next/navigation';

import { CareerHub } from '@game/lib/career/careerHub';
import { playerPageOriginOf } from '@game/lib/players/playerPageOrigin';
import { gamePaths } from '@game/navigation/gamePaths';
import { PlayerScreen } from '@game/screens/playerScreen/playerScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getPlayerPage } from '@game/server/data/players/getPlayerPage';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function PlayerPage({
  params,
  searchParams,
}: {
  params: Promise<{ playerId: string }>;
  searchParams: SearchParams;
}) {
  const { playerId } = await params;
  const player = await requireTeamPlayer(gamePaths.player(playerId));
  const [hub, page, query] = await Promise.all([
    getHub(player),
    getPlayerPage(player, playerId),
    searchParams,
  ]);
  if (page === null) {
    notFound();
  }
  return (
    <>
      <CareerHub snapshot={hub} />
      <PlayerScreen page={page} origin={playerPageOriginOf(query)} />
    </>
  );
}
