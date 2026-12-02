import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { LeagueLobby } from './leagueLobby';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/leagues/startLeague', () => ({ startLeague: vi.fn() }));

const league = {
  leagueId: 'l',
  groupId: 'g',
  name: 'A liga',
  code: 'K7M4QX9P',
  status: 'lobby' as const,
  deadlineMinutes: 1260,
  timeZone: 'UTC',
  owner: false,
  seats: [{ username: 'ana', teamId: 'team-gb', you: true, ready: null, outOfPlayoffs: false }],
  clubs: [{ teamId: 'team-gb', name: 'Green Bay Packers', heldBy: 'ana' }],
  ownSeat: { teamId: 'team-gb', playing: true },
  hasSoloCareer: false,
  champion: null,
};

describe('the league lobby', () => {
  it('shows the members, the code and the wait for the owner', () => {
    render(<LeagueLobby league={league} />);

    expect(screen.getByRole('heading', { name: 'Sala de espera' })).toBeVisible();
    expect(screen.getByText('Green Bay Packers')).toBeVisible();
    expect(screen.getByDisplayValue('K7M4QX9P')).toBeVisible();
    expect(screen.getByText('Aguardando o dono começar a liga.')).toBeVisible();
  });

  it('does not tell the owner to wait for themselves', () => {
    render(<LeagueLobby league={{ ...league, owner: true }} />);

    expect(screen.queryByText('Aguardando o dono começar a liga.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Começar liga' })).toBeDisabled();
  });
});
