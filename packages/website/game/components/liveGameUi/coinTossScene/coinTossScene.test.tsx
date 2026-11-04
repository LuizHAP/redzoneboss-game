import type { CoinTossResult } from '@endzone/shared/types/ceremony';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CoinTossScene } from './coinTossScene';

import { COIN_FLIP_MS } from '@game/lib/gamePlay/coinToss';
import type { TeamInfo } from '@game/lib/gamePlay/types';

let reducedMotion = false;
vi.mock('@game/hooks/usePrefersReducedMotion/usePrefersReducedMotion', () => ({
  usePrefersReducedMotion: () => reducedMotion,
}));

const PACKERS: TeamInfo = {
  id: 'team-gb',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  logoUrl: '/logos/gb.svg',
};

const COLTS: TeamInfo = {
  id: 'team-ind',
  name: 'Colts',
  city: 'Indianapolis',
  abbreviation: 'IND',
  primaryColor: '#002C5F',
  secondaryColor: '#A2AAAD',
};

const coltsWin: CoinTossResult = {
  winningTeamId: COLTS.id,
  homeWins: false,
  decision: 'defer',
  receivingTeamId: PACKERS.id,
  kickingTeamId: COLTS.id,
};

describe('CoinTossScene', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    reducedMotion = false;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("puts each team's mark on a face: the logo, or the abbreviation without one", () => {
    render(<CoinTossScene homeTeam={PACKERS} awayTeam={COLTS} result={null} />);

    expect(screen.getByTestId('coin-face-home').querySelector('img')).toHaveAttribute(
      'src',
      '/logos/gb.svg'
    );
    expect(screen.getByTestId('coin-face-away')).toHaveTextContent('IND');
  });

  it('flies with "The coin is in the air", then lands on the winner, who defers', () => {
    render(<CoinTossScene homeTeam={PACKERS} awayTeam={COLTS} result={coltsWin} />);

    expect(screen.getByText('The coin is in the air')).toBeInTheDocument();
    expect(screen.getByTestId('coin').style.animation).toContain('coin-toss-away');
    expect(screen.getByTestId('coin')).not.toHaveAttribute('data-landed');

    act(() => {
      vi.advanceTimersByTime(COIN_FLIP_MS);
    });

    expect(screen.getByTestId('coin')).toHaveAttribute('data-landed', 'away');
    expect(screen.getByText(/wins the toss and defers/).closest('p')).toHaveTextContent(
      'IND wins the toss and defers'
    );
    expect(screen.getByText(/will receive/).closest('p')).toHaveTextContent('GB will receive');
  });

  it('shows the result at once, without the flight, when the system asks for less motion', () => {
    reducedMotion = true;
    render(<CoinTossScene homeTeam={PACKERS} awayTeam={COLTS} result={coltsWin} />);

    expect(screen.getByTestId('coin')).toHaveAttribute('data-landed', 'away');
    expect(screen.getByTestId('coin').style.animation).toBe('');
    expect(screen.getByText(/wins the toss and defers/).closest('p')).toHaveTextContent(
      'IND wins the toss and defers'
    );
    expect(screen.queryByText('The coin is in the air')).not.toBeInTheDocument();
  });
});
