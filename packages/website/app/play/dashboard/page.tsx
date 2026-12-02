import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { DashboardScreen } from '@game/screens/dashboardScreen/dashboardScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { readRecapWeek } from '@game/server/data/hub/readRecapWeek';
import { getPlayoffBracket } from '@game/server/data/season/getPlayoffBracket';
import { getOwnSeasonCard } from '@game/server/data/seasonCard/getOwnSeasonCard';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const player = await requireTeamPlayer(gamePaths.dashboard);
  const { recap } = await searchParams;
  const hub = await getHub(player, readRecapWeek(recap));
  const readId = crypto.randomUUID();
  const completed = hub?.season?.status === 'completed';
  const [bracket, seasonCard] = completed
    ? await Promise.all([getPlayoffBracket(hub.season!.id), getOwnSeasonCard(player)])
    : [null, undefined];
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <DashboardScreen
          bracket={bracket}
          agenda={hub?.agenda ?? null}
          employedOffer={hub?.employedOffer ?? null}
          readId={readId}
          seasonCard={seasonCard}
          league={hub?.league ?? null}
        />
      </Suspense>
    </>
  );
}
