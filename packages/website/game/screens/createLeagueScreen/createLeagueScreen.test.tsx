import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CreateLeagueScreen } from './createLeagueScreen';

const createLeague = vi.fn();
vi.mock('@game/server/actions/leagues/createLeague', () => ({
  createLeague: (input: unknown) => createLeague(input),
}));

const props = {
  clubs: [{ teamId: 'team-gb', name: 'Green Bay Packers' }],
  defaultTime: '21:00',
  username: 'lpansarini',
};

describe('the create league screen', () => {
  it('shows the form first, then the invite card after the league is made', async () => {
    createLeague.mockResolvedValue({
      ok: true,
      data: { groupId: 'g-1', code: 'K7M4QX9P', name: 'Os Amigos' },
    });
    render(<CreateLeagueScreen {...props} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Criar liga com amigos' })).toBeVisible();
    expect(screen.queryByText(/Liga criada/)).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nome da liga'), { target: { value: 'Os Amigos' } });
    fireEvent.change(screen.getByLabelText('Seu clube'), { target: { value: 'team-gb' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar liga' }));

    await waitFor(() => expect(screen.getByText(/Liga criada/)).toBeInTheDocument());
    expect(screen.getByDisplayValue('K7M4QX9P')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Criar liga' })).toBeDisabled();
  });
});
