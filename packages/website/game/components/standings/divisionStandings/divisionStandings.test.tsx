import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DivisionStandings } from './divisionStandings';

function team(
  abbreviation: string,
  wins: number,
  losses: number,
  ties: number,
  pointDifferential = 0
) {
  return {
    teamId: `team-${abbreviation.toLowerCase()}`,
    teamName: `${abbreviation} Team`,
    teamCity: abbreviation,
    abbreviation,
    conference: 'NFC',
    division: 'North',
    primaryColor: '#203731',
    secondaryColor: '#FFB612',
    logoUrl: null,
    wins,
    losses,
    ties,
    pointsFor: Math.max(pointDifferential, 0),
    pointsAgainst: Math.max(-pointDifferential, 0),
    divisionRank: null,
    conferenceRank: null,
  };
}

function pctOf(abbreviation: string): string {
  const row = screen.getByText(`${abbreviation} Team`).closest('tr')!;
  return within(row).getAllByText(/^\d?\.\d{3}$/)[0]!.textContent!;
}

describe('DivisionStandings', () => {
  it("shows each team's logo beside its rank", () => {
    render(
      <DivisionStandings
        standings={{
          NFC: { North: [{ ...team('GB', 1, 0, 0), logoUrl: '/teamLogos/gb.png' }] },
        }}
        selectedConference="NFC"
      />
    );

    expect(screen.getByRole('img', { name: 'GB GB Team' })).toHaveAttribute(
      'src',
      '/teamLogos/gb.png'
    );
  });

  it('counts a tie as half a win and prints a perfect record as 1.000', () => {
    render(
      <DivisionStandings
        standings={{
          NFC: { North: [team('GB', 1, 0, 0), team('MIN', 1, 0, 1), team('CHI', 0, 0, 0)] },
        }}
        selectedConference="NFC"
      />
    );

    expect(pctOf('GB')).toBe('1.000');
    expect(pctOf('MIN')).toBe('.750');
    expect(pctOf('CHI')).toBe('.000');
  });

  it('keeps the server order, so a tied 7-8-1 stays above a 7-9-0', () => {
    render(
      <DivisionStandings
        standings={{
          NFC: { North: [team('NYJ', 7, 8, 1, -20), team('BUF', 7, 9, 0, 40)] },
        }}
        selectedConference="NFC"
      />
    );

    const rows = screen.getAllByRole('row').map((r) => r.textContent ?? '');
    const names = ['NYJ Team', 'BUF Team'].map((n) => rows.findIndex((r) => r.includes(n)));

    expect(names[0]).toBeLessThan(names[1]!);
  });
});
