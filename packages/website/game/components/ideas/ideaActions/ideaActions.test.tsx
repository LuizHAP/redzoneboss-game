import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { IdeaActions } from './ideaActions';

describe('IdeaActions', () => {
  it('links to the form and to the own list', () => {
    render(<IdeaActions />);

    expect(screen.getByRole('link', { name: 'Enviar ideia' })).toHaveAttribute(
      'href',
      '/play/ideas/new'
    );
    expect(screen.getByRole('link', { name: 'Minhas ideias' })).toHaveAttribute(
      'href',
      '/play/ideas/mine'
    );
  });
});
