import { connection } from 'next/server';
import { Suspense } from 'react';

import { AboutScreen } from '@game/screens/aboutScreen/aboutScreen';
import { getLatestReleases } from '@game/server/data/releases/getLatestReleases';

export default async function AboutPage() {
  // The releases cache reads the clock, which cacheComponents allows only in a dynamic render.
  await connection();
  const releases = await getLatestReleases();
  return (
    <Suspense>
      <AboutScreen releases={releases} />
    </Suspense>
  );
}
