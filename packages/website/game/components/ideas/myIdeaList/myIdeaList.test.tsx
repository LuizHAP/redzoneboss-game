import type { MyIdea } from '@endzone/shared/types/ideas';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MyIdeaList } from './myIdeaList';

const base: MyIdea = {
  id: 'a',
  title: 'Primeira',
  description: 'Montar e salvar jogadas.',
  moderation: 'pending',
  declineReason: null,
  status: 'voting',
  showUsername: false,
  createdAt: '2026-11-28T15:00:00.000Z',
  votes: null,
};

describe('MyIdeaList', () => {
  it('lists the ideas in the order given', () => {
    render(
      <MyIdeaList ideas={[base, { ...base, id: 'b', title: 'Segunda' }]} username="lpansarini" />
    );

    const rows = within(screen.getByRole('region', { name: 'Minhas ideias' })).getAllByRole(
      'listitem'
    );
    expect(rows.map((row) => within(row).getByRole('heading').textContent)).toEqual([
      'Primeira',
      'Segunda',
    ]);
  });
});
