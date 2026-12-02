'use client';

import Link from 'next/link';
import { useState } from 'react';

import type { CreateLeagueScreenProps } from './types';

import { CreateLeagueForm } from '@game/components/leagues/createLeagueForm/createLeagueForm';
import { LeagueInviteCard } from '@game/components/leagues/leagueInviteCard/leagueInviteCard';
import { gamePaths } from '@game/navigation/gamePaths';
import type { CreatedLeague } from '@game/server/actions/leagues/types';

import { LEAGUE_TEXTS } from '@/lib/leagues/leagueMessages';

export function CreateLeagueScreen({ clubs, defaultTime, username }: CreateLeagueScreenProps) {
  const [created, setCreated] = useState<CreatedLeague | null>(null);

  return (
    <div className="page" data-testid="create-league-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <div>
          <Link
            href={gamePaths.groups}
            className="inline-flex min-h-8 items-center text-[13px] font-semibold text-red-600 hover:underline dark:text-red-400"
          >
            ← Grupos
          </Link>
          <h1 className="mt-1 font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
            {LEAGUE_TEXTS.createTitle}
          </h1>
        </div>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <CreateLeagueForm
            clubs={clubs}
            defaultTime={defaultTime}
            username={username}
            onCreated={setCreated}
            done={created !== null}
          />
          {created !== null && (
            <LeagueInviteCard name={created.name} code={created.code} groupId={created.groupId} />
          )}
        </div>
      </main>
    </div>
  );
}
