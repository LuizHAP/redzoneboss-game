import type { DraftBlockData } from '@endzone/shared/types/draft';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { DraftBlock } from './draftBlock';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const base: DraftBlockData = {
  state: 'waiting',
  currentOverall: 1,
  currentSlot: { overall: 1, round: 1, pickInRound: 1 },
  nextCoachSlot: { overall: 14, round: 1, pickInRound: 14 },
  totalPicks: 224,
  classSize: 262,
  coachPickCount: 7,
  coachPicksLeft: 7,
  rookiesSigned: 0,
  rookiePayroll: 0,
  topPick: null,
  rosterOver: null,
};

describe('the Central draft block', () => {
  it('says the draft is up next, with the first pick and the class size', () => {
    render(<DraftBlock draft={base} year={2027} />);

    expect(screen.getByText('2027 Draft')).toBeInTheDocument();
    expect(screen.getByText('Up next')).toBeInTheDocument();
    expect(screen.getByText('#14')).toBeInTheDocument();
    expect(screen.getByText('262')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start the draft' })).toHaveAttribute(
      'href',
      '/play/draft'
    );
  });

  it('calls the coach to the clock with the slot and the picks made', () => {
    render(
      <DraftBlock
        draft={{
          ...base,
          state: 'on_clock',
          currentOverall: 14,
          currentSlot: { overall: 14, round: 1, pickInRound: 14 },
          coachPicksLeft: 7,
        }}
        year={2027}
      />
    );

    expect(screen.getByText('On the clock')).toBeInTheDocument();
    expect(screen.getByText('1.14')).toBeInTheDocument();
    expect(screen.getByText('13')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Make your pick' })).toBeInTheDocument();
  });

  it('shows the signed rookies, the payroll and the top pick when complete, and the trim warning', () => {
    render(
      <DraftBlock
        draft={{
          ...base,
          state: 'complete',
          currentOverall: null,
          currentSlot: null,
          nextCoachSlot: null,
          coachPicksLeft: 0,
          rookiesSigned: 7,
          rookiePayroll: 8_910_000,
          topPick: {
            id: 'p',
            name: 'Tre Whitfield',
            position: 'SS',
            age: 21,
            college: 'LSU',
            rangeLow: 64,
            rangeHigh: 72,
            potential: 'A',
            rank: 15,
            overall: 72,
            salary: 3_620_000,
            years: 4,
            slot: { overall: 14, round: 1, pickInRound: 14 },
          },
          rosterOver: { active: 59, limit: 53 },
        }}
        year={2027}
      />
    );

    expect(screen.getByText('Complete')).toBeInTheDocument();
    expect(screen.getByText('$8.91M')).toBeInTheDocument();
    expect(screen.getByText('SS · 72')).toBeInTheDocument();
    expect(screen.getByText('Tre Whitfield, 1.14')).toBeInTheDocument();
    expect(screen.getByText('Roster at 59: cut down to 53 before week 1.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Make your pick' })).not.toBeInTheDocument();
  });
});
