import type { Metadata } from 'next';

import { RankingScreen } from '@game/screens/rankingScreen/rankingScreen';
import { getRankingPage } from '@game/server/data/ranking/getRankingPage';
import { readRankingQuery } from '@game/server/data/ranking/readRankingQuery';

export const metadata: Metadata = {
  title: 'Coach ranking · Redzone Boss',
  description:
    'The Redzone Boss coach ranking: the best coaches of the week, the best single season and the career, with a podium and the top 100.',
  alternates: { canonical: '/ranking' },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function RankingPage({ searchParams }: { searchParams: SearchParams }) {
  const { board } = readRankingQuery(await searchParams);
  const page = await getRankingPage();
  return <RankingScreen page={page} board={board} now={new Date().toISOString()} />;
}
