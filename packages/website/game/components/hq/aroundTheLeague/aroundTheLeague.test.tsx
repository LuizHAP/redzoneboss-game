import { render, screen, within } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import { AroundTheLeague } from './aroundTheLeague';

import { makeHubGame, makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';

function renderBlock(games = makeHubSnapshot().weekGames) {
  render(<AroundTheLeague games={games} week={7} teamId="team-gb" />);
}

describe('AroundTheLeague', () => {
  it('lists every game of the week', () => {
    renderBlock();

    expect(screen.getAllByRole('listitem')).toHaveLength(16);
  });

  it.each([
    ['in_progress', 'Live'],
    ['completed', 'Final'],
    ['postponed', 'Postponed'],
  ] as const)('shows a %s game with the away team first, both scores and "%s"', (status, label) => {
    renderBlock([makeHubGame(7, 'GB', 'NO', status, [27, 20])]);

    const row = screen.getByRole('listitem');
    const marks = within(row).getAllByRole('img');
    expect(marks.map((mark) => mark.getAttribute('aria-label'))).toEqual([
      'New Orleans Saints',
      'Green Bay Packers',
    ]);
    expect(within(row).getByText('20')).toBeInTheDocument();
    expect(within(row).getByText('27')).toBeInTheDocument();
    expect(within(row).getByText(label)).toBeInTheDocument();
  });

  it('shows a scheduled game without a score', () => {
    renderBlock([makeHubGame(7, 'GB', 'NO', 'scheduled')]);

    const row = screen.getByRole('listitem');
    expect(within(row).getByText('Scheduled')).toBeInTheDocument();
    expect(row).not.toHaveTextContent(/\d/);
  });

  it('counts the live and final games of the week in the header', () => {
    renderBlock([
      makeHubGame(7, 'GB', 'NO', 'in_progress', [7, 3]),
      makeHubGame(7, 'DET', 'MIN', 'completed', [24, 17]),
      makeHubGame(7, 'CHI', 'DAL', 'completed', [10, 13]),
      makeHubGame(7, 'ATL', 'SEA'),
    ]);

    expect(screen.getByText('Week 7 · 1 live · 2 final')).toBeInTheDocument();
  });

  it('shows only the week when nothing has started', () => {
    renderBlock([makeHubGame(7, 'GB', 'NO')]);

    expect(screen.getByText('Week 7')).toBeInTheDocument();
  });

  it('says so when the week has no games', () => {
    renderBlock([]);

    expect(screen.getByText('No games this week.')).toBeInTheDocument();
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('Week 7')).not.toBeInTheDocument();
  });
});
