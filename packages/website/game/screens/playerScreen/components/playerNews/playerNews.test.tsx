import type { NewsType } from '@endzone/shared/types/news';
import type { PlayerPageNews } from '@endzone/shared/types/playerPage';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayerNews } from './playerNews';

import { hubTeams } from '@game/__tests__/mocks/hubSnapshot';

function item(overrides: Partial<PlayerPageNews> = {}): PlayerPageNews {
  return {
    id: 'n1',
    week: 7,
    type: 'market',
    importance: 2,
    title: 'Packers sign WR Jordan Reed to a 3-year deal',
    body: 'Jordan Reed joins the Packers.',
    teams: [hubTeams.GB!],
    ...overrides,
  };
}

describe('the news on the player page', () => {
  it('shows Offseason for week 0 and the week otherwise', () => {
    render(<PlayerNews news={[item({ id: 'a', week: 0 }), item({ id: 'b', week: 7 })]} />);

    expect(screen.getByText('Offseason')).toBeInTheDocument();
    expect(screen.getByText('Week 7')).toBeInTheDocument();
    expect(screen.queryByText('Week 0')).not.toBeInTheDocument();
  });

  it('renders a story of a type it does not know with an empty label', () => {
    render(<PlayerNews news={[item({ type: 'unknown' as NewsType, title: 'Strange news' })]} />);

    expect(screen.getByText('Strange news')).toBeInTheDocument();
    expect(screen.getByText('Jordan Reed joins the Packers.')).toBeInTheDocument();
  });
});
