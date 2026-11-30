import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { InjuryChip } from './injuryChip';

describe('InjuryChip', () => {
  it.each([
    [1, false, 'Out · 1 wk', 'Out for 1 week'],
    [5, false, 'Out · 5 wks', 'Out for 5 weeks'],
    [0, true, 'Out · season', 'Out for the season'],
  ])('shows %i weeks (season %s) as %s', (weeksLeft, seasonEnding, text, name) => {
    render(<InjuryChip injury={{ weeksLeft, seasonEnding }} />);

    expect(screen.getByLabelText(name).textContent).toBe(text);
  });
});
