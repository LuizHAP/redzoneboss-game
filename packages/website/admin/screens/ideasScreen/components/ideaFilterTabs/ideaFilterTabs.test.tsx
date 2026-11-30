import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { IdeaFilterTabs } from './ideaFilterTabs';

describe('IdeaFilterTabs', () => {
  it('links the three filters with their counts and marks the current one', () => {
    render(<IdeaFilterTabs filter="approved" counts={{ pending: 4, approved: 12, declined: 3 }} />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Pendentes4', 'Aprovadas12', 'Recusadas3']);
    expect(tabs.map((tab) => tab.getAttribute('href'))).toEqual([
      '/admin/ideas',
      '/admin/ideas?filter=approved',
      '/admin/ideas?filter=declined',
    ]);
    expect(tabs.map((tab) => tab.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ]);
  });
});
