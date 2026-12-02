import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CreateLeagueForm } from './createLeagueForm';

const createLeague = vi.fn();
vi.mock('@game/server/actions/leagues/createLeague', () => ({
  createLeague: (input: unknown) => createLeague(input),
}));

const CLUBS = [
  { teamId: 'team-gb', name: 'Green Bay Packers' },
  { teamId: 'team-kc', name: 'Kansas City Chiefs' },
];

function renderForm(onCreated = vi.fn()) {
  render(
    <CreateLeagueForm
      clubs={CLUBS}
      defaultTime="21:00"
      username="lpansarini"
      onCreated={onCreated}
      done={false}
    />
  );
  return onCreated;
}

beforeEach(() => {
  createLeague.mockReset();
});

describe('the create league form', () => {
  it('defaults the deadline to 21:00 and offers each club once', () => {
    renderForm();

    expect(screen.getByLabelText('Horário-limite diário')).toHaveValue('21:00');
    expect(screen.getAllByRole('option', { name: /Packers|Chiefs/ })).toHaveLength(2);
  });

  it('shows the field error for a short name and does not call the action', () => {
    renderForm();
    fireEvent.change(screen.getByLabelText('Nome da liga'), { target: { value: 'ab' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar liga' }));

    expect(screen.getByRole('alert')).toHaveTextContent('O nome deve ter de 3 a 30 caracteres.');
    expect(createLeague).not.toHaveBeenCalled();
  });

  it("sends the name, the time, the browser's time zone and the club", async () => {
    createLeague.mockResolvedValue({
      ok: true,
      data: { groupId: 'g', code: 'K7M4QX9P', name: 'Os Amigos' },
    });
    const onCreated = renderForm();
    fireEvent.change(screen.getByLabelText('Nome da liga'), { target: { value: 'Os Amigos' } });
    fireEvent.change(screen.getByLabelText('Seu clube'), { target: { value: 'team-kc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar liga' }));

    await waitFor(() => expect(onCreated).toHaveBeenCalled());
    expect(createLeague).toHaveBeenCalledWith({
      name: 'Os Amigos',
      deadlineTime: '21:00',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      teamId: 'team-kc',
    });
  });

  it("shows a refusal's text", async () => {
    createLeague.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Você já está em uma liga com amigos. Saia dela para criar ou entrar em outra.',
    });
    renderForm();
    fireEvent.change(screen.getByLabelText('Nome da liga'), { target: { value: 'Os Amigos' } });
    fireEvent.change(screen.getByLabelText('Seu clube'), { target: { value: 'team-gb' } });
    fireEvent.click(screen.getByRole('button', { name: 'Criar liga' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Você já está em uma liga');
  });
});
