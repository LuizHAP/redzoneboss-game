import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RecapHighlights } from './recapHighlights';

import { makeNewsItem } from '@game/__tests__/mocks/newsItems';

describe('the recap highlights', () => {
  it('lists each big story with its type and title', () => {
    render(
      <RecapHighlights
        highlights={[
          makeNewsItem({ id: 'a', type: 'record', title: 'A record falls', importance: 3 }),
          makeNewsItem({ id: 'b', type: 'result', title: 'A rout', importance: 3 }),
        ]}
      />
    );

    const rows = within(screen.getByRole('list', { name: 'Week highlights' })).getAllByRole(
      'listitem'
    );
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('Record')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('A record falls')).toBeInTheDocument();
  });

  it('shows a highlight of a type it does not know with an empty label', () => {
    render(
      <RecapHighlights
        highlights={[makeNewsItem({ id: 'u', type: 'unknown' as never, title: 'Strange news' })]}
      />
    );

    expect(screen.getByText('Strange news')).toBeInTheDocument();
  });
});
