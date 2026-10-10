import { render, screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { RecentResults } from './recentResults';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';

describe('RecentResults', () => {
  const { results } = makeHubSnapshot();

  it('lists the results newest first, with the team score first', () => {
    render(<RecentResults games={results} teamId="team-gb" />);

    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(5);
    expect(within(rows[0]!).getByText('W')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('24–17')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('vs')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('Minnesota Vikings')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('Wk 6')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('L')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('20–31')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('@')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Detroit Lions')).toBeInTheDocument();
  });

  it('says no games were played yet', () => {
    render(<RecentResults games={[]} teamId="team-gb" />);

    expect(screen.getByText('No games played yet')).toBeInTheDocument();
  });
});
