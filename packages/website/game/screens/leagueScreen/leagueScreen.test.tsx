import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LeagueScreen } from './leagueScreen';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/leagues/takeClub', () => ({ takeClub: vi.fn() }));
vi.mock('@game/server/actions/leagues/switchWorld', () => ({ switchWorld: vi.fn() }));

const base = {
  leagueId: 'l',
  groupId: 'g',
  name: 'A liga',
  code: 'K7M4QX9P',
  status: 'lobby' as const,
  deadlineMinutes: 1260,
  timeZone: 'UTC',
  owner: false,
  seats: [],
  clubs: [{ teamId: 'team-gb', name: 'Green Bay Packers', heldBy: null }],
  ownSeat: null,
  hasSoloCareer: false,
  champion: null,
};

describe('the league screen', () => {
  it('shows the club picker to a member with no club', () => {
    render(<LeagueScreen league={base} />);

    expect(screen.getByRole('heading', { level: 1, name: 'A liga' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Escolha seu clube' })).toBeVisible();
  });

  it('shows the lobby to a member with a club in a lobby league', () => {
    render(<LeagueScreen league={{ ...base, ownSeat: { teamId: 'team-gb', playing: true } }} />);

    expect(screen.getByRole('heading', { name: 'Sala de espera' })).toBeVisible();
  });

  it('shows the champion and the missing next season when complete', () => {
    render(
      <LeagueScreen
        league={{
          ...base,
          status: 'complete',
          ownSeat: { teamId: 'team-gb', playing: true },
          champion: { teamId: 'team-gb' },
        }}
      />
    );

    expect(screen.getByText('Campeão: Green Bay Packers.')).toBeVisible();
    expect(
      screen.getByText('A próxima temporada ainda não está disponível nas ligas com amigos.')
    ).toBeVisible();
  });

  it('shows the world switch of a running league and a link to the Central', () => {
    render(
      <LeagueScreen
        league={{ ...base, status: 'running', ownSeat: { teamId: 'team-gb', playing: true } }}
      />
    );

    expect(screen.getByRole('button', { name: 'Minha carreira' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Central →' })).toHaveAttribute(
      'href',
      '/play/dashboard'
    );
  });
});
