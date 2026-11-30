import Link from 'next/link';

import type { JoinGroupScreenProps } from './types';

import { JoinCodeForm } from '@game/components/groups/joinCodeForm/joinCodeForm';
import { gamePaths } from '@game/navigation/gamePaths';

export function JoinGroupScreen({ initialCode, lockedMinutes, fromLink }: JoinGroupScreenProps) {
  return (
    <div className="page" data-testid="join-group-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <div>
          <Link
            href={gamePaths.groups}
            className="inline-flex min-h-8 items-center text-[13px] font-semibold text-red-600 hover:underline dark:text-red-400"
          >
            ← Grupos
          </Link>
          <h1 className="mt-1 font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
            Entrar com código
          </h1>
        </div>
        <JoinCodeForm
          initialCode={initialCode}
          lockedMinutes={lockedMinutes}
          via={fromLink ? 'link' : 'code'}
        />
      </main>
    </div>
  );
}
