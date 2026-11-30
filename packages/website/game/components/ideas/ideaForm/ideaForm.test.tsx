import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IdeaForm } from './ideaForm';

const submitIdea = vi.fn();
vi.mock('@game/server/actions/ideas/submitIdea', () => ({
  submitIdea: (input: unknown) => submitIdea(input),
}));

const props = { username: 'lpansarini', usernameChosen: true, limitReached: false };
const TITLE = 'Playbook próprio';
const DESCRIPTION = 'Montar e salvar jogadas ofensivas para a carreira.';

async function fill(title = TITLE, description = DESCRIPTION) {
  await userEvent.type(screen.getByLabelText('Título'), title);
  await userEvent.type(screen.getByLabelText('Descrição'), description);
}

beforeEach(() => submitIdea.mockReset());

describe('IdeaForm', () => {
  it('counts the characters left and then the ones over', async () => {
    render(<IdeaForm {...props} />);
    expect(screen.getByText('80 restantes')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Título'), 'abc');
    expect(screen.getByText('77 restantes')).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('Descrição'));
    await userEvent.paste('a'.repeat(503));
    expect(screen.getByText('3 a mais')).toBeInTheDocument();
  });

  it('shows the field errors and calls no action for a short title and a long description', async () => {
    render(<IdeaForm {...props} />);
    await fill('Oi', 'a'.repeat(1));
    await userEvent.click(screen.getByLabelText('Descrição'));
    await userEvent.paste('a'.repeat(510));

    await userEvent.click(screen.getByRole('button', { name: 'Enviar ideia' }));

    expect(screen.getByText('Escreva um título de 3 a 80 caracteres.')).toBeInTheDocument();
    expect(screen.getByText('A descrição passa de 500 caracteres.')).toBeInTheDocument();
    expect(submitIdea).not.toHaveBeenCalled();
  });

  it('shows the short description error', async () => {
    render(<IdeaForm {...props} />);
    await fill(TITLE, 'curta');

    await userEvent.click(screen.getByRole('button', { name: 'Enviar ideia' }));

    expect(screen.getByText('Escreva uma descrição de 10 a 500 caracteres.')).toBeInTheDocument();
    expect(submitIdea).not.toHaveBeenCalled();
  });

  it('selects Anônimo by default and names the username in the other choice', () => {
    render(<IdeaForm {...props} />);

    expect(screen.getByRole('radio', { name: 'Anônimo' })).toBeChecked();
    expect(
      screen.getByRole('radio', { name: 'Mostrar meu nome de usuário (lpansarini)' })
    ).not.toBeChecked();
  });

  it('sends the idea with the choice and confirms it', async () => {
    submitIdea.mockResolvedValue({ ok: true, data: { ideasThisWeek: 1 } });
    render(<IdeaForm {...props} />);
    await fill();
    await userEvent.click(
      screen.getByRole('radio', { name: 'Mostrar meu nome de usuário (lpansarini)' })
    );

    await userEvent.click(screen.getByRole('button', { name: 'Enviar ideia' }));

    expect(submitIdea).toHaveBeenCalledWith({
      title: TITLE,
      description: DESCRIPTION,
      showUsername: true,
    });
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Ideia enviada. Ela aparece no mural depois de aprovada.'
    );
    expect(screen.getByRole('link', { name: 'Voltar ao mural' })).toHaveAttribute(
      'href',
      '/play/ideas'
    );
  });

  it('keeps the fields and shows the message of a refusal', async () => {
    submitIdea.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Você já enviou 3 ideias nos últimos 7 dias. Você poderá enviar outra em 01/12.',
      code: 'limit_reached',
    });
    render(<IdeaForm {...props} />);
    await fill();

    await userEvent.click(screen.getByRole('button', { name: 'Enviar ideia' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Você poderá enviar outra em 01/12.'
    );
    expect(screen.getByLabelText('Título')).toHaveValue(TITLE);
  });

  it('shows the failure text when the answer has no message', async () => {
    submitIdea.mockResolvedValue({ ok: false, error: 'failed' });
    render(<IdeaForm {...props} />);
    await fill();

    await userEvent.click(screen.getByRole('button', { name: 'Enviar ideia' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível enviar sua ideia. Tente de novo em instantes.'
    );
  });

  it('points an account without a username to choosing one and refuses the name, not Anônimo', async () => {
    submitIdea.mockResolvedValue({ ok: true, data: { ideasThisWeek: 1 } });
    render(<IdeaForm {...props} usernameChosen={false} />);
    await fill();

    expect(
      screen.getByText('Escolha seu nome de usuário para aparecer com ele.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Escolher nome de usuário →' })).toHaveAttribute(
      'href',
      '/play/username?returnUrl=%2Fplay%2Fideas%2Fnew'
    );

    await userEvent.click(screen.getByRole('radio', { name: /Mostrar meu nome de usuário/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar ideia' }));
    expect(submitIdea).not.toHaveBeenCalled();
    expect(
      screen.getAllByText('Escolha seu nome de usuário para aparecer com ele.')
    ).not.toHaveLength(0);

    await userEvent.click(screen.getByRole('radio', { name: 'Anônimo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enviar ideia' }));
    expect(submitIdea).toHaveBeenCalledTimes(1);
  });

  it('is inert at the limit', async () => {
    render(<IdeaForm {...props} limitReached />);
    await fill();

    const button = screen.getByRole('button', { name: 'Enviar ideia' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(button);

    expect(submitIdea).not.toHaveBeenCalled();
  });

  it('has a submit button at least 44 px tall', () => {
    render(<IdeaForm {...props} />);

    expect(screen.getByRole('button', { name: 'Enviar ideia' }).className).toContain('min-h-11');
  });
});
