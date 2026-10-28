import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { WeekSelector } from './weekSelector';

function renderSelector(regularWeeks: number, selectedWeek = regularWeeks + 1) {
  const onWeekChange = vi.fn();
  render(
    <WeekSelector
      currentWeek={regularWeeks + 1}
      totalWeeks={regularWeeks + 4}
      regularWeeks={regularWeeks}
      selectedWeek={selectedWeek}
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

      expect(screen.getByRole('button', { name: 'WC' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: String(regularWeeks) })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'SB' }));
      expect(onWeekChange).toHaveBeenCalledWith(wildCard + 3);
    }
  );

  it('offers every week as a chip and marks only the chosen one', async () => {
    const user = userEvent.setup();
    const onWeekChange = renderSelector(18, 5);

    expect(screen.getByRole('button', { name: '5' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getAllByRole('button', { pressed: true })).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: '12' }));
    expect(onWeekChange).toHaveBeenCalledWith(12);
  });

  it('goes back to the current week from another one', async () => {
    const user = userEvent.setup();
    const onWeekChange = renderSelector(18, 5);

    await user.click(screen.getByRole('button', { name: /Go to current week/ }));
    expect(onWeekChange).toHaveBeenCalledWith(19);
  });

  it('says it is the current week instead of offering the way back', () => {
    renderSelector(18);

    expect(screen.getByText('Current week')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Go to current week/ })).not.toBeInTheDocument();
  });
});
