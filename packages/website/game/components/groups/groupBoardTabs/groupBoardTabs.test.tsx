import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GroupBoardTabs } from './groupBoardTabs';

import { GROUP_ID } from '@game/__tests__/mocks/groupPage';

describe('GroupBoardTabs', () => {
  it('links the three boards, the week without a query', () => {
    render(<GroupBoardTabs groupId={GROUP_ID} current="week" />);

    const nav = screen.getByRole('navigation', { name: 'Ranking do grupo' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Semana' })).toHaveAttribute(
      'href',
      `/play/groups/${GROUP_ID}`
    );
    expect(screen.getByRole('link', { name: 'Melhor temporada' })).toHaveAttribute(
      'href',
      `/play/groups/${GROUP_ID}?board=season`
    );
    expect(screen.getByRole('link', { name: 'Carreira' })).toHaveAttribute(
      'href',
      `/play/groups/${GROUP_ID}?board=career`
    );
  });

  it.each([
    ['week', 'Semana'],
    ['season', 'Melhor temporada'],
    ['career', 'Carreira'],
  ] as const)('marks only %s as the current page', (current, label) => {
    render(<GroupBoardTabs groupId={GROUP_ID} current={current} />);

    const marked = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page');
    expect(marked.map((link) => link.textContent)).toEqual([label]);
  });

  it('keeps each tab at least 44 px tall', () => {
    render(<GroupBoardTabs groupId={GROUP_ID} current="week" />);

    for (const link of screen.getAllByRole('link')) {
      expect(link.className).toMatch(/\bmin-h-11\b/);
    }
  });
});
