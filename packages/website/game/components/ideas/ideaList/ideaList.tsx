import type { IdeaListProps } from './types';

import { IdeaRow } from '@game/components/ideas/ideaRow/ideaRow';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function IdeaList({ ideas }: IdeaListProps) {
  return (
    <section
      aria-label={ideaMessages.listLabel}
      className="overflow-hidden rounded-lg border bg-card"
    >
      <ul>
        {ideas.map((idea) => (
          <IdeaRow key={idea.id} idea={idea} />
        ))}
      </ul>
    </section>
  );
}
