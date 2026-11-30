import { IdeaCard } from './components/ideaCard/ideaCard';
import { IdeaFilterTabs } from './components/ideaFilterTabs/ideaFilterTabs';
import type { IdeasScreenProps } from './types';

import { adminIdeaMessages } from '@admin/lib/ideas/adminIdeaMessages';

/** The ideas queue: approve, decline with a reason, fix a title, set the status of an approved idea. */
export function IdeasScreen({ filter, ideas, counts }: IdeasScreenProps) {
  return (
    <section aria-labelledby="ideias" className="flex flex-col gap-4 px-4 py-5 md:px-9 md:py-8">
      <div className="flex flex-col gap-1">
        <h2 id="ideias" className="font-display text-[22px] font-semibold uppercase tracking-wide">
          {adminIdeaMessages.heading}
        </h2>
        <p className="max-w-[640px] text-[13px] text-admin-muted">
          {adminIdeaMessages.explanation}
        </p>
      </div>
      <IdeaFilterTabs filter={filter} counts={counts} />
      {ideas.length === 0 ? (
        <p className="rounded-xl border border-admin-line bg-admin-surface px-[22px] py-7 text-sm text-admin-muted">
          {adminIdeaMessages.empty[filter]}
        </p>
      ) : (
        <ul className="flex flex-col gap-3.5">
          {ideas.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} />
          ))}
        </ul>
      )}
    </section>
  );
}
