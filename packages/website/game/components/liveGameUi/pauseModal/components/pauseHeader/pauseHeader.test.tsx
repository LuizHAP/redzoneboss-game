import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PauseHeader } from './pauseHeader';

describe('PauseHeader', () => {
  it('titles the menu Pausa with the stadium under it', () => {
    render(
      <PauseHeader
        stadium={{ id: 's', name: 'Arrowhead Stadium', city: 'Kansas City' }}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: 'Pausa' })).toBeInTheDocument();
    expect(screen.getByText('Arrowhead Stadium · Kansas City')).toBeInTheDocument();
  });

  it('has no stadium line without a stadium', () => {
    render(<PauseHeader stadium={null} onClose={vi.fn()} />);

    expect(screen.queryByText(/·/)).not.toBeInTheDocument();
  });

  it('closes from a 44 px button', () => {
    const onClose = vi.fn();
    render(<PauseHeader stadium={null} onClose={onClose} />);

    const close = screen.getByRole('button', { name: 'Voltar ao jogo' });
    fireEvent.click(close);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(close).toHaveClass('h-11', 'w-11');
  });
});
