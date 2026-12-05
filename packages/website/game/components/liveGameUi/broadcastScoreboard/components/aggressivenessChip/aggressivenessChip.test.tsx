import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AggressivenessChip } from './aggressivenessChip';

describe('AggressivenessChip', () => {
  it.each([
    ['conservative', 'Conservador', 1],
    ['balanced', 'Equilibrado', 2],
    ['aggressive', 'Agressivo', 3],
  ] as const)('shows %s as %s with %i lit bars', (level, label, lit) => {
    render(<AggressivenessChip side="home" level={level} fixed={false} />);

    const chip = screen.getByTestId('aggressiveness-chip-home');
    expect(chip).toHaveTextContent(label);
    expect(chip).toHaveAttribute('data-level', level);
    expect(chip).toHaveAttribute('data-fixed', 'false');
    expect(
      screen.getAllByTestId('aggressiveness-bar').filter((bar) => bar.dataset.lit === 'true')
    ).toHaveLength(lit);
  });

  it('shows the lock tag only for a fixed level', () => {
    const { rerender } = render(<AggressivenessChip side="away" level="balanced" fixed={false} />);
    expect(screen.queryByTestId('aggressiveness-lock')).not.toBeInTheDocument();

    rerender(<AggressivenessChip side="away" level="balanced" fixed />);

    expect(screen.getByTestId('aggressiveness-lock')).toHaveTextContent('fixo');
    expect(screen.getByTestId('aggressiveness-chip-away')).toHaveAttribute('data-fixed', 'true');
  });
});
