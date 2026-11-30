import type { IdeasScreenProps } from './types';

import { EmptyIdeas } from '@game/components/ideas/emptyIdeas/emptyIdeas';
import { IdeaActions } from '@game/components/ideas/ideaActions/ideaActions';
import { IdeaList } from '@game/components/ideas/ideaList/ideaList';
import { IdeaNotice } from '@game/components/ideas/ideaNotice/ideaNotice';
import { IdeasViewTracker } from '@game/components/ideas/ideasViewTracker/ideasViewTracker';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function IdeasScreen({ ideas, votedCount }: IdeasScreenProps) {
  return (
    <div className="page" data-testid="ideas-page">
      <main className="page-content mx-auto flex w-full max-w-[1040px] flex-col gap-4">
        <IdeasViewTracker ideaCount={ideas.length} votedCount={votedCount} />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="mt-1 font-display text-[26px] font-bold uppercase leading-tight tracking-wide sm:text-3xl">
              {ideaMessages.heading}
            </h1>
            <p className="mt-1.5 max-w-2xl text-[15px] text-muted-foreground">
              {ideaMessages.subtitle}
            </p>
          </div>
          <IdeaActions />
        </div>
        <IdeaNotice />
        {ideas.length === 0 ? <EmptyIdeas /> : <IdeaList ideas={ideas} />}
      </main>
    </div>
  );
}
