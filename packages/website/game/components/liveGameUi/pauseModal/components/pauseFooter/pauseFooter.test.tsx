import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PauseFooter } from './pauseFooter';

describe('PauseFooter', () => {
  it('tells how to go back to the game', () => {
    render(<PauseFooter isAwaitingDecision={false} />);

    expect(screen.getByText('ESC')).toBeInTheDocument();
    expect(screen.getByText(/para voltar ao jogo/)).toBeInTheDocument();
  });

  it('asks for the decision first while one is pending', () => {
    render(<PauseFooter isAwaitingDecision />);

    expect(screen.getByText('Decida para continuar')).toBeInTheDocument();
    expect(screen.queryByText('ESC')).not.toBeInTheDocument();
  });
});
