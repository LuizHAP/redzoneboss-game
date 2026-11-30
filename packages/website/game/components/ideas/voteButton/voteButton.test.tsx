import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VoteButton } from './voteButton';

const setIdeaVote = vi.fn();
vi.mock('@game/server/actions/ideas/setIdeaVote', () => ({
  setIdeaVote: (input: unknown) => setIdeaVote(input),
}));

const IDEA_ID = '5c1a0000-0000-4000-8000-0000000000e1';

beforeEach(() => setIdeaVote.mockReset());

describe('VoteButton', () => {
  it('shows Votar, then Votado with aria-pressed after the vote', async () => {
    setIdeaVote.mockResolvedValue({ ok: true, data: { ideaId: IDEA_ID, voted: true, votes: 48 } });
    render(<VoteButton ideaId={IDEA_ID} voted={false} votes={47} closed={false} />);

    const button = screen.getByRole('button', { name: 'Votar, 47 votos' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).toHaveTextContent('Votar');

    await userEvent.click(button);

    const voted = await screen.findByRole('button', { name: 'Votado, 48 votos' });
    expect(voted).toHaveAttribute('aria-pressed', 'true');
    expect(voted).toHaveTextContent('Votado');
  });

  it('is closed on a Feito idea: Encerrada, aria-disabled, no call', async () => {
    render(<VoteButton ideaId={IDEA_ID} voted={false} votes={12} closed />);

    const button = screen.getByRole('button', { name: 'Encerrada, 12 votos' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveTextContent('Encerrada');

    await userEvent.click(button);

    expect(setIdeaVote).not.toHaveBeenCalled();
  });

  it('shows the refusal in an alert and goes back to Votar', async () => {
    setIdeaVote.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Esta ideia não está disponível para voto.',
      code: 'vote_unavailable',
    });
    render(<VoteButton ideaId={IDEA_ID} voted={false} votes={18} closed={false} />);

    await userEvent.click(screen.getByRole('button'));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Esta ideia não está disponível para voto.'
    );
    expect(screen.getByRole('button')).toHaveTextContent('Votar');
  });

  it('is at least 44 px tall', () => {
    render(<VoteButton ideaId={IDEA_ID} voted={false} votes={1} closed={false} />);

    expect(screen.getByRole('button').className).toContain('min-h-14');
  });
});
