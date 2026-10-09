import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { DivisionTable } from './divisionTable';

import { makeHubSnapshot } from '@/__tests__/mocks/hubSnapshot';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

describe('DivisionTable', () => {
  const { division } = makeHubSnapshot();

  it('lists the four teams in the order given, with record, PCT and differential', () => {
    render(<DivisionTable divisionName="NFC North" rows={division} teamId="team-gb" />);

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getByRole('img').getAttribute('aria-label'))).toEqual([
      'Detroit Lions',
      'Green Bay Packers',
      'Minnesota Vikings',
      'Chicago Bears',
    ]);
    expect(within(rows[0]!).getByText('4-2-0')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('.667')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('+30')).toBeInTheDocument();
    expect(within(rows[2]!).getByText('-12')).toBeInTheDocument();
  });

  it('prints a perfect record and an even differential', () => {
    const [first] = division;
    render(
      <DivisionTable
        divisionName="NFC North"
        rows={[{ ...first!, wins: 6, losses: 0, winPercentage: 1, pointDifferential: 0 }]}
        teamId="team-gb"
      />
    );

    expect(screen.getByText('1.000')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
  });

  it('is titled with the division', () => {
    render(<DivisionTable divisionName="NFC North" rows={division} teamId="team-gb" />);

    expect(screen.getByRole('heading', { name: 'NFC North' })).toBeInTheDocument();
  });

  it("highlights the team's own row", () => {
    render(<DivisionTable divisionName="NFC North" rows={division} teamId="team-gb" />);

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[1]).toHaveAttribute('aria-current', 'true');
    expect(within(rows[1]!).getByText('You')).toBeInTheDocument();
    expect(rows[0]).not.toHaveAttribute('aria-current');
    expect(within(rows[0]!).queryByText('You')).not.toBeInTheDocument();
  });

  it('links to the standings', () => {
    render(<DivisionTable divisionName="NFC North" rows={division} teamId="team-gb" />);

    expect(screen.getByRole('link', { name: 'Standings' })).toHaveAttribute('href', '/standings');
  });
});
