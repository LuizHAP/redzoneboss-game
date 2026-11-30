import Link from 'next/link';

import type { NewIdeaScreenProps } from './types';

import { IdeaForm } from '@game/components/ideas/ideaForm/ideaForm';
import { IdeaQuotaNotice } from '@game/components/ideas/ideaQuotaNotice/ideaQuotaNotice';
import { gamePaths } from '@game/navigation/gamePaths';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function NewIdeaScreen({ quota, username, usernameChosen }: NewIdeaScreenProps) {
  const limitReached = quota.nextSlotAt !== null;

  return (
    <div className="page" data-testid="new-idea-page">
      <main className="page-content mx-auto flex w-full max-w-[640px] flex-col gap-4">
        <div>
          <Link
            href={gamePaths.ideas}
            className="inline-flex min-h-8 items-center text-[13px] font-semibold text-primary"
          >
            {ideaMessages.back}
          </Link>
          <h1 className="mt-1 font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
            {ideaMessages.send}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[15px] text-muted-foreground">
            {ideaMessages.sendSubtitle}
          </p>
        </div>
        {quota.nextSlotAt !== null && <IdeaQuotaNotice nextSlotAt={quota.nextSlotAt} />}
        <IdeaForm username={username} usernameChosen={usernameChosen} limitReached={limitReached} />
      </main>
    </div>
  );
}
