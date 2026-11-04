import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DriveSummary } from './driveSummary';

import type { TeamInfo } from '@game/lib/gamePlay/types';

const ATL: TeamInfo = {
  id: 'ATL',
  name: 'Falcons',
  city: 'Atlanta',
  abbreviation: 'ATL',
  primaryColor: '#A71930',
  secondaryColor: '#000000',
};

// The drive's numbers were kept on the game state and shown nowhere
describe('DriveSummary', () => {
  it('shows the drive of the team with the ball under a bar in its color', () => {
    render(<DriveSummary team={ATL} drive={{ plays: 3, yards: 38, seconds: 92 }} />);

    expect(screen.getByRole('heading', { name: /ATL DRIVE$/ })).toBeInTheDocument();
    expect(screen.getByTestId('drive-plays')).toHaveTextContent('3');
    expect(screen.getByTestId('drive-yards')).toHaveTextContent('38');
    expect(screen.getByTestId('drive-time')).toHaveTextContent('1:32');
    expect(screen.getByTestId('drive-summary').style.borderTopColor).toBe('rgb(185, 28, 53)');
  });

  it('starts a drive at nothing', () => {
    render(<DriveSummary team={ATL} drive={{ plays: 0, yards: 0, seconds: 0 }} />);
    expect(screen.getByTestId('drive-time')).toHaveTextContent('0:00');
  });

  it('names no team while no one has the ball', () => {
    render(<DriveSummary team={null} drive={{ plays: 0, yards: 0, seconds: 0 }} />);
    expect(screen.getByRole('heading', { name: 'DRIVE' })).toBeInTheDocument();
  });
});
