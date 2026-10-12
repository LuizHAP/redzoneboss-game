import { Suspense } from 'react';
import { prerender } from 'react-dom/static';
import { describe, expect, it, vi } from 'vitest';

import { GameLeagueIdentity } from './gameLeagueIdentity';

import { useLeagueIdentity } from '@game/lib/leagueIdentity/leagueIdentityContext';

vi.mock('next/server', () => ({ connection: () => Promise.resolve() }));
vi.mock('@/lib/leagueIdentity/readLeagueIdentity', () => ({
  readLeagueIdentity: () =>
    Promise.resolve({
      leagueName: 'Redzone League',
      leagueShortName: 'RZL',
      conferenceNames: { AFC: 'Red', NFC: 'Blue' },
      conferenceFullNames: { AFC: 'Red Conference', NFC: 'Blue Conference' },
      finalGameName: 'Boss Bowl',
    }),
}));

function FinalGameName() {
  return <span>{useLeagueIdentity().finalGameName}</span>;
}

describe('GameLeagueIdentity', () => {
  it('hands the league names read on the server to the game', async () => {
    const { prelude } = await prerender(
      <Suspense>
        <GameLeagueIdentity>
          <FinalGameName />
        </GameLeagueIdentity>
      </Suspense>
    );

    await expect(new Response(prelude).text()).resolves.toContain('Boss Bowl');
  });
});
