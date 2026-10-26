import type { HubPlayoffSeed, HubPlayoffs } from '@endzone/shared/types/hub';
import type { PlayoffFinish } from '@endzone/shared/types/season';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayoffPicture } from './playoffPicture';

import { hubTeams } from '@game/__tests__/mocks/hubSnapshot';

const NFC = ['GB', 'DET', 'MIN', 'CHI', 'NO', 'ATL', 'DAL'];
const AFC = ['SF', 'SEA', 'GB', 'DET', 'MIN', 'CHI', 'NO'];

function seeds(abbreviations: string[], finishOf: (seed: number) => PlayoffFinish | null) {
  return abbreviations.map(
    (abbreviation, i): HubPlayoffSeed => ({
      seed: i + 1,
      team: { ...hubTeams[abbreviation]!, id: `${abbreviation}-${i}` },
      wins: 12 - i,
      losses: 4 + i,
      ties: 0,
      finish: finishOf(i + 1),
    })
  );
}

function renderPicture(round: HubPlayoffs['round'], finishOf = () => null as PlayoffFinish | null) {
  render(
    <PlayoffPicture
      playoffs={{
        round,
        seeds: { NFC: seeds(NFC, finishOf), AFC: seeds(AFC, finishOf) },
        teamSeed: 1,
        teamFinish: null,
      }}
      teamId="GB-0"
      conference="NFC"
    />
  );
}

describe('PlayoffPicture', () => {
  it('lists both conferences seed by seed, marking the team and resting the 1 seed', () => {
    renderPicture('wild_card');

    const rows = screen.getAllByRole('listitem');
    expect(rows).toHaveLength(14);
    expect(rows[0]).toHaveTextContent('Packers');
    const own = rows.find((row) => row.getAttribute('aria-current') === 'true')!;
    expect(own).toHaveTextContent('1');
    expect(own).toHaveTextContent('You');
    expect(own).toHaveTextContent('12-4-0');
    expect(within(own).getByText('Bye')).toBeInTheDocument();
    expect(screen.getAllByText('Alive')).toHaveLength(12);
    expect(
      screen.getByText('Seeds 1–4 won their division. The 1 seed rests this round.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Bracket/ })).toHaveAttribute('href', '/play/schedule');
  });

  it('marks the teams already out with the round they lost in', () => {
    renderPicture('divisional', () => null);
    expect(screen.queryByText('Bye')).not.toBeInTheDocument();

    renderPicture('divisional', ((seed: number) => (seed >= 5 ? 'wild_card' : null)) as never);
    expect(screen.getAllByText('Out · WC').length).toBeGreaterThanOrEqual(6);
  });
});
