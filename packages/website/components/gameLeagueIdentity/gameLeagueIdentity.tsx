import { connection } from 'next/server';
import type { ReactNode } from 'react';

import { LeagueIdentityProvider } from '@game/lib/leagueIdentity/leagueIdentityContext';

import { readLeagueIdentity } from '@/lib/leagueIdentity/readLeagueIdentity';

// The identity's cache reads the clock, which cacheComponents only allows after request data.
export async function GameLeagueIdentity({ children }: { children: ReactNode }) {
  await connection();
  const identity = await readLeagueIdentity();
  return <LeagueIdentityProvider identity={identity}>{children}</LeagueIdentityProvider>;
}
