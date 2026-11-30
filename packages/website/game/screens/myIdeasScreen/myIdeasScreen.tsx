import Link from 'next/link';

import type { MyIdeasScreenProps } from './types';

import { MyIdeaList } from '@game/components/ideas/myIdeaList/myIdeaList';
import { buttonVariants } from '@game/components/ui/button/button';
import { gamePaths } from '@game/navigation/gamePaths';

import { ideaMessages, quotaLine } from '@/lib/ideas/ideaMessages';

export function MyIdeasScreen({ ideas, quota, username }: MyIdeasScreenProps) {
  const send = (
    <Link href={gamePaths.ideasNew} className={`${buttonVariants()} min-h-11 font-bold`}>
      {ideaMessages.send}
    </Link>
  );

  return (
    <div className="page" data-testid="my-ideas-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <Link
              href={gamePaths.ideas}
              className="inline-flex min-h-8 items-center text-[13px] font-semibold text-primary"
            >
              {ideaMessages.back}
            </Link>
            <h1 className="mt-1 font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
              {ideaMessages.mine}
            </h1>
            <p className="mt-1.5 max-w-2xl text-[15px] text-muted-foreground">
              {quotaLine(quota.used)}
            </p>
          </div>
          {ideas.length > 0 && send}
        </div>
        {ideas.length === 0 ? (
          <section
            aria-label={ideaMessages.mineEmpty}
            className="rounded-lg border bg-card p-4 sm:p-5"
          >
            <p className="mb-3.5 text-base">{ideaMessages.mineEmpty}</p>
            {send}
          </section>
        ) : (
          <MyIdeaList ideas={ideas} username={username} />
        )}
      </main>
    </div>
  );
}
