import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { OffseasonSummary } from './offseasonSummary';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const player = (
  id: string,
  firstName: string,
  lastName: string,
  position: string,
  overall: number,
  age: number
) => ({
  id,
  firstName,
  lastName,
  position,
  number: 10,
  overall,
  age,
});

describe('OffseasonSummary', () => {
  it("lists the team's retirements with their rookies, and its risers and fallers", () => {
    render(
      <OffseasonSummary
        summary={{
          year: 2026,
          retirements: [
            {
              player: player('k', 'Rolf', 'Lindqvist', 'K', 74, 39),
              seasons: 17,
              replacedBy: player('r', 'Jide', 'Abara', 'K', 61, 22),
              slot: 'starting K',
            },
          ],
          risers: [{ player: player('wr', 'Tomas', 'Reyes', 'WR', 88, 24), before: 84, after: 88 }],
          fallers: [{ player: player('qb', 'Dan', 'Harlan', 'QB', 84, 36), before: 88, after: 84 }],
        }}
      />
    );

    expect(screen.getByText('The 2026 offseason')).toBeInTheDocument();
    expect(
      screen.getByText('Everyone is a year older. Here is what changed on your roster.')
    ).toBeInTheDocument();
    expect(screen.getByText('Retired · 1')).toBeInTheDocument();
    expect(screen.getByText('Retired at 39 · 74 OVR · 17 seasons')).toBeInTheDocument();
    expect(screen.getByText('J. Abara')).toBeInTheDocument();
    expect(screen.getByText('Age 22 · 61 OVR · takes the starting K spot')).toBeInTheDocument();
    expect(screen.getByText('T. Reyes')).toBeInTheDocument();
    expect(screen.getByText('+4')).toBeInTheDocument();
    expect(screen.getByText('−4')).toBeInTheDocument();
  });

  it('says so when nobody retired', () => {
    render(<OffseasonSummary summary={{ year: 2026, retirements: [], risers: [], fallers: [] }} />);

    expect(screen.getByText('Nobody retired from your team.')).toBeInTheDocument();
    expect(screen.getAllByText('Nobody this time.')).toHaveLength(2);
  });

  it('counts its roster link as its own feature', async () => {
    const user = userEvent.setup();
    render(<OffseasonSummary summary={{ year: 2026, retirements: [], risers: [], fallers: [] }} />);

    await user.click(screen.getByRole('link', { name: /Roster/ }));

    expect(trackEvent).toHaveBeenCalledWith('feature_used', {
      feature: 'central.offseason_summary',
    });
  });
});
