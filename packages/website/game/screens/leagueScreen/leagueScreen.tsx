import Link from 'next/link';

import type { LeagueScreenProps } from './types';

import { ClubPicker } from '@game/components/leagues/clubPicker/clubPicker';
import { LeagueLobby } from '@game/components/leagues/leagueLobby/leagueLobby';
import { WorldSwitch } from '@game/components/leagues/worldSwitch/worldSwitch';
import { gamePaths } from '@game/navigation/gamePaths';

import { championText, LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

function Body({ league }: LeagueScreenProps) {
  if (league.ownSeat === null) return <ClubPicker groupId={league.groupId} clubs={league.clubs} />;
  if (league.status === 'lobby') return <LeagueLobby league={league} />;
  const champion = league.clubs.find((club) => club.teamId === league.champion?.teamId);
  return (
    <section className="flex flex-col gap-3">
      <WorldSwitch
        active={league.ownSeat.playing ? 'league' : 'solo'}
        leagueName={league.name}
        hasSolo={league.hasSoloCareer}
      />
      {league.status === 'complete' && champion !== undefined && (
        <p className="font-display text-xl font-semibold">{championText(champion.name)}</p>
      )}
      {league.status === 'complete' && (
        <p className="text-[15px] text-muted-foreground">{LEAGUE_TEXTS.seasonNextMissing}</p>
      )}
      <Link
        href={gamePaths.dashboard}
        className="inline-flex min-h-11 items-center text-sm font-bold text-red-600 hover:underline dark:text-red-400"
      >
        Central →
      </Link>
    </section>
  );
}

export function LeagueScreen({ league }: LeagueScreenProps) {
  return (
    <div className="page" data-testid="league-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <div>
          <Link
            href={gamePaths.groups}
            className="inline-flex min-h-8 items-center text-[13px] font-semibold text-red-600 hover:underline dark:text-red-400"
          >
            ← Grupos
          </Link>
          <h1 className="mt-1 font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
            {league.name}
          </h1>
        </div>
        <Body league={league} />
      </main>
    </div>
  );
}
