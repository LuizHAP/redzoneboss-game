import { Suspense } from 'react';

import { CareerHub } from '@game/lib/career/careerHub';
import { gamePaths } from '@game/navigation/gamePaths';
import { NewsScreen } from '@game/screens/newsScreen/newsScreen';
import { getHub } from '@game/server/data/hub/getHub';
import { getNewsPage } from '@game/server/data/news/getNewsPage';
import { readNewsQuery } from '@game/server/data/news/readNewsQuery';
import { requireTeamPlayer } from '@game/server/session/requirePlayer';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NewsPage({ searchParams }: { searchParams: SearchParams }) {
  const player = await requireTeamPlayer(gamePaths.news);
  const { type, page, source } = readNewsQuery(await searchParams);
  const [hub, news] = await Promise.all([getHub(player), getNewsPage(player, { type, page })]);
  return (
    <>
      <CareerHub snapshot={hub} />
      <Suspense>
        <NewsScreen news={news} source={source} />
      </Suspense>
    </>
  );
}
