import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { NewIdeaScreen } from './newIdeaScreen';

vi.mock('@game/server/actions/ideas/submitIdea', () => ({ submitIdea: vi.fn() }));

const open = { used: 1, limit: 3, nextSlotAt: null };

describe('NewIdeaScreen', () => {
  it('shows the heading, the subtitle, the back link and the form', () => {
    render(<NewIdeaScreen quota={open} username="lpansarini" usernameChosen />);

    expect(screen.getByRole('heading', { level: 1, name: 'Enviar ideia' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Ela passa por aprovação antes de aparecer no mural. Você pode enviar até 3 ideias a cada 7 dias.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Ideias' })).toHaveAttribute('href', '/play/ideas');
    expect(screen.getByLabelText('Título')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the limit message with its date before any attempt and disables the submit', () => {
    render(
      <NewIdeaScreen
        quota={{ used: 3, limit: 3, nextSlotAt: '2026-12-01T15:00:00.000Z' }}
        username="lpansarini"
        usernameChosen
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Você poderá enviar outra em 01/12.');
    expect(screen.getByRole('button', { name: 'Enviar ideia' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
  });
});
