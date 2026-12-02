'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { ClubPickerProps } from './types';

import { cn } from '@game/lib/utils';
import { takeClub } from '@game/server/actions/leagues/takeClub';

import { LEAGUE_TEXTS, takenBy } from '@/lib/leagues/leagueMessages';

export function ClubPicker({ groupId, clubs }: ClubPickerProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const pick = async (teamId: string) => {
    setProblem(null);
    setPending(true);
    const result = await takeClub({ groupId, teamId });
    setPending(false);
    if (result.ok) return router.refresh();
    setProblem(result.message ?? LEAGUE_TEXTS.failed);
    if (result.code === 'club_taken') router.refresh();
  };

  return (
    <section aria-label={LEAGUE_TEXTS.pickerHeading} className="min-w-0">
      <h2 className="font-display text-xl font-semibold">{LEAGUE_TEXTS.pickerHeading}</h2>
      <p className="mb-3 mt-1 text-[13px] text-muted-foreground">{LEAGUE_TEXTS.pickerNote}</p>
      {problem !== null && (
        <p role="alert" className="mb-3 text-sm text-red-700 dark:text-red-400">
          {problem}
        </p>
      )}
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {clubs.map((club) => (
          <li key={club.teamId}>
            <button
              type="button"
              disabled={pending || club.heldBy !== null}
              onClick={() => {
                void pick(club.teamId);
              }}
              className={cn(
                'flex min-h-11 w-full flex-col items-start rounded-lg border bg-card px-3 py-2 text-left text-sm',
                club.heldBy === null ? 'hover:border-foreground' : 'opacity-60'
              )}
            >
              <span className="font-semibold">{club.name}</span>
              {club.heldBy !== null && (
                <span className="text-xs text-muted-foreground">{takenBy(club.heldBy)}</span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
