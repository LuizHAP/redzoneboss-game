'use client';

import { createContext, useContext, type ReactNode } from 'react';

import { REAL_LEAGUE_IDENTITY } from '@/lib/leagueIdentity/realLeagueIdentity';
import type { LeagueIdentity } from '@/lib/leagueIdentity/types';

const LeagueIdentityContext = createContext<LeagueIdentity>(REAL_LEAGUE_IDENTITY);

export function LeagueIdentityProvider({
  identity,
  children,
}: {
  identity: LeagueIdentity;
  children: ReactNode;
}) {
  return (
    <LeagueIdentityContext.Provider value={identity}>{children}</LeagueIdentityContext.Provider>
  );
}

export function useLeagueIdentity(): LeagueIdentity {
  return useContext(LeagueIdentityContext);
}
