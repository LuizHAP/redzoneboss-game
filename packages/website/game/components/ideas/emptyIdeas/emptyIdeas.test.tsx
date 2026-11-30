import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { EmptyIdeas } from './emptyIdeas';

describe('EmptyIdeas', () => {
  it('invites the first idea', () => {
    render(<EmptyIdeas />);

    expect(screen.getByText('Ainda não há ideias. Envie a primeira.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Enviar ideia' })).toHaveAttribute(
      'href',
      '/play/ideas/new'
    );
  });
});
