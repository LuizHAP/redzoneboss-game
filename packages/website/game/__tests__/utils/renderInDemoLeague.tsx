import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';

import { LeagueIdentityProvider } from '@game/lib/leagueIdentity/leagueIdentityContext';

import type { LeagueIdentity } from '@/lib/leagueIdentity/types';

export const DEMO_LEAGUE_IDENTITY: LeagueIdentity = {
  leagueName: 'Redzone League',
  leagueShortName: 'RZL',
  conferenceNames: { AFC: 'Red', NFC: 'Blue' },
  conferenceFullNames: { AFC: 'Red Conference', NFC: 'Blue Conference' },
  finalGameName: 'Boss Bowl',
};

export function renderInDemoLeague(ui: ReactElement): RenderResult {
  return render(
    <LeagueIdentityProvider identity={DEMO_LEAGUE_IDENTITY}>{ui}</LeagueIdentityProvider>
  );
}

function isTeam(value: object): value is { city: string; name: string; abbreviation: string } {
  return 'city' in value && 'name' in value && 'abbreviation' in value;
}

// Mirrors yarn db:demo-league: every team keeps its city and loses its nickname.
export function withCityOnlyTeams<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item: unknown) => withCityOnlyTeams(item)) as T;
  if (value === null || typeof value !== 'object') return value;
  const copy = Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, withCityOnlyTeams(item)])
  );
  return (isTeam(value) ? { ...copy, name: value.city } : copy) as T;
}
