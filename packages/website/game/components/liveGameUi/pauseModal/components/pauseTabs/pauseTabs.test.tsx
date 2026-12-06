import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PauseTabs } from './pauseTabs';

describe('PauseTabs', () => {
  it('lists the three tabs and marks the active one', () => {
    render(<PauseTabs active="stats" isAwaitingDecision={false} onSelect={vi.fn()} />);

    expect(screen.getByRole('tablist')).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([
      'Jogadas',
      'Estatísticas',
      'Decisões',
    ]);
    expect(screen.getByRole('tab', { name: 'Estatísticas' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByRole('tab', { name: 'Jogadas' })).toHaveAttribute('aria-selected', 'false');
  });

  it('paints the active tab in the live red with a 44 px target', () => {
    render(<PauseTabs active="stats" isAwaitingDecision={false} onSelect={vi.fn()} />);

    expect(screen.getByRole('tab', { name: 'Estatísticas' })).toHaveClass('bg-broadcast-live');
    expect(screen.getByRole('tab', { name: 'Jogadas' })).toHaveClass('min-h-11');
  });

  it('selects the tab that was clicked', () => {
    const onSelect = vi.fn();
    render(<PauseTabs active="stats" isAwaitingDecision={false} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Decisões' }));

    expect(onSelect).toHaveBeenCalledWith('decisions');
  });

  it('flags Decisões only while a decision is pending', () => {
    const { rerender } = render(
      <PauseTabs active="stats" isAwaitingDecision={false} onSelect={vi.fn()} />
    );
    expect(screen.queryByTestId('decision-dot')).not.toBeInTheDocument();

    rerender(<PauseTabs active="stats" isAwaitingDecision onSelect={vi.fn()} />);
    expect(screen.getByTestId('decision-dot')).toBeInTheDocument();
  });
});
