import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { GameDayView } from './gameDayView';

import { makeHubGame } from '@game/__tests__/mocks/hubSnapshot';

function renderView(division: string | null, divisionLabel: string | null) {
  const game = makeHubGame(7, 'GB', 'NO');
  return render(
    <GameDayView
      game={{ ...game, matchup: { ...game.matchup, division } }}
      strength={null}
      divisionLabel={divisionLabel}
      actionLabel="Play"
      onOpenGame={vi.fn()}
    />
  );
}

describe('the game day view division lines', () => {
  it('renders no line and no empty bordered wrapper with neither', () => {
    const { container } = renderView(null, null);

    expect(screen.queryByText(/In division/)).not.toBeInTheDocument();
    expect(container.querySelector('.contents')).toBeNull();
    expect(container.querySelector('[class*="lg:border-t"]')).toBeNull();
  });

  it('puts no rule above the division alone', () => {
    const { container } = renderView('Saints', null);

    expect(screen.getByText('In division · Saints')).toBeInTheDocument();
    expect(container.querySelector('[class*="lg:border-t"]')).toBeNull();
  });

  it('joins both lines with a dot under one rule', () => {
    const { container } = renderView('Saints', '2nd in NFC North');

    expect(screen.getByText('In division · Saints')).toBeInTheDocument();
    expect(screen.getByText('2nd in NFC North')).toBeInTheDocument();
    expect(container.querySelectorAll('[class*="lg:border-t "]').length).toBeGreaterThan(0);
  });
});
