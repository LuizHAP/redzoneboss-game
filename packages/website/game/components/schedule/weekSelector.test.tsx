import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { WeekSelector } from './weekSelector';

function renderSelector(regularWeeks: number) {
  const onWeekChange = vi.fn();
  render(
    <WeekSelector
      currentWeek={regularWeeks + 1}
      totalWeeks={regularWeeks + 4}
      regularWeeks={regularWeeks}
      selectedWeek={regularWeeks + 1}
      onWeekChange={onWeekChange}
    />
  );
  return onWeekChange;
}

describe('WeekSelector', () => {
  it.each([
    [17, 18],
    [18, 19],
  ])(
    'puts the Wild Card the week after a %i-week regular season',
    async (regularWeeks, wildCard) => {
      const user = userEvent.setup();
      const onWeekChange = renderSelector(regularWeeks);

      expect(screen.getAllByText('Wild Card').length).toBeGreaterThan(0);
      await user.click(screen.getByRole('button', { name: 'SB' }));
      expect(onWeekChange).toHaveBeenCalledWith(wildCard + 3);
    }
  );
});
