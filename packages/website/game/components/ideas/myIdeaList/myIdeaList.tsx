import type { MyIdeaListProps } from './types';

import { MyIdeaRow } from '@game/components/ideas/myIdeaRow/myIdeaRow';

import { ideaMessages } from '@/lib/ideas/ideaMessages';

export function MyIdeaList({ ideas, username }: MyIdeaListProps) {
  return (
    <section aria-label={ideaMessages.mine} className="overflow-hidden rounded-lg border bg-card">
      <ul>
        {ideas.map((idea) => (
          <MyIdeaRow key={idea.id} idea={idea} username={username} />
        ))}
      </ul>
    </section>
  );
}
