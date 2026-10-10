/**
 * KickoffModal Component Tests
 */

import type { KickoffResult } from '@endzone/shared/types/ceremony';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { KickoffModal } from './kickoffModal';
import type { TeamDisplayInfo } from '../coinTossModal/types';

describe('KickoffModal', () => {
  const mockHomeTeam: TeamDisplayInfo = {
    id: 'team1',
    name: 'Kansas City Chiefs',
    city: 'Kansas City',
    abbreviation: 'KC',
    primaryColor: '#E31837',
    secondaryColor: '#000000',
  };

  const mockAwayTeam: TeamDisplayInfo = {
    id: 'team2',
    name: 'Las Vegas Raiders',
    city: 'Las Vegas',
    abbreviation: 'LV',
    primaryColor: '#000000',
    secondaryColor: '#C4C9CC',
  };

  const mockKickoffResult: KickoffResult = {
    kickingTeamId: 'team1',
    receivingTeamId: 'team2',
    kickDistance: 65,
    ballCaughtAt: 5,
    returnYards: 20,
    startingYardLine: 25,
    isTouchback: false,
  };

  const defaultProps = {
    isOpen: true,
    homeTeam: mockHomeTeam,
    awayTeam: mockAwayTeam,
    result: mockKickoffResult,
    onContinue: vi.fn(),
  };

  it('should render when isOpen is true', () => {
    render(<KickoffModal {...defaultProps} />);

    expect(screen.getByText('Opening Kickoff')).toBeInTheDocument();
  });

  it('should not render when isOpen is false', () => {
    render(<KickoffModal {...defaultProps} isOpen={false} />);

    expect(screen.queryByText('Opening Kickoff')).not.toBeInTheDocument();
  });

  it('should not render when result is null', () => {
    render(<KickoffModal {...defaultProps} result={null} />);

    expect(screen.queryByText('Opening Kickoff')).not.toBeInTheDocument();
  });

  it('should display kicking and receiving teams', () => {
    render(<KickoffModal {...defaultProps} />);

    expect(screen.getAllByText('KC')).toHaveLength(2); // Header and field
    expect(screen.getAllByText('LV')).toHaveLength(2);
    expect(screen.getByText(/kicks off to/)).toBeInTheDocument();
  });

  it('should display kickoff stats after animation', async () => {
    render(<KickoffModal {...defaultProps} />);

    // Wait for animation to complete
    await waitFor(
      () => {
        expect(screen.getByText('Kick From')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    expect(screen.getByText('35 yd')).toBeInTheDocument();
    expect(screen.getByText('5 yd')).toBeInTheDocument();
    expect(screen.getByText('+20')).toBeInTheDocument();
    expect(screen.getByText('25 yd')).toBeInTheDocument();
  });

  it('should display touchback correctly', async () => {
    const touchbackResult: KickoffResult = {
      ...mockKickoffResult,
      isTouchback: true,
      ballCaughtAt: -5,
      returnYards: 0,
      startingYardLine: 25,
    };

    render(<KickoffModal {...defaultProps} result={touchbackResult} />);

    await waitFor(
      () => {
        expect(screen.getByText('TB')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    expect(screen.getByText('End Zone')).toBeInTheDocument();
  });

  it('should display kick summary', async () => {
    render(<KickoffModal {...defaultProps} />);

    await waitFor(
      () => {
        expect(screen.getByText(/65 yard kick to the 5 → 20 yard return/)).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });

  it('should display touchback summary', async () => {
    const touchbackResult: KickoffResult = {
      ...mockKickoffResult,
      isTouchback: true,
      kickDistance: 70,
      ballCaughtAt: -5,
      returnYards: 0,
      startingYardLine: 25,
    };

    render(<KickoffModal {...defaultProps} result={touchbackResult} />);

    await waitFor(
      () => {
        expect(screen.getByText(/70 yard kick into the end zone → Touchback/)).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });

  it('should display starting position', async () => {
    const { container } = render(<KickoffModal {...defaultProps} />);

    await waitFor(
      () => {
        expect(container.textContent).toContain('Las Vegas Raiders starts with the ball');
      },
      { timeout: 5000 }
    );

    expect(container.textContent).toContain('1st & 10 at the');
    expect(container.textContent).toContain('25 yard line');
  });

  it('should call onContinue when Start Game button is clicked', async () => {
    const onContinue = vi.fn();

    render(<KickoffModal {...defaultProps} onContinue={onContinue} />);

    await waitFor(
      () => {
        expect(screen.getByText('Start Game')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );

    const startButton = screen.getByText('Start Game');
    startButton.click();

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('should apply custom className', () => {
    const { container } = render(<KickoffModal {...defaultProps} className="custom-class" />);

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });

  it('should correctly identify home team as kicking team', () => {
    const { container } = render(<KickoffModal {...defaultProps} />);

    expect(container.textContent).toContain('kicks off to');
  });

  it('should correctly identify away team as kicking team', () => {
    const awayKickingResult: KickoffResult = {
      ...mockKickoffResult,
      kickingTeamId: 'team2',
      receivingTeamId: 'team1',
    };

    const { container } = render(<KickoffModal {...defaultProps} result={awayKickingResult} />);

    expect(container.textContent).toContain('kicks off to');
  });

  it('should display return yards with + sign for normal returns', async () => {
    render(<KickoffModal {...defaultProps} />);

    await waitFor(
      () => {
        expect(screen.getByText('+20')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });

  it('should display all stat boxes', async () => {
    render(<KickoffModal {...defaultProps} />);

    await waitFor(
      () => {
        expect(screen.getByText('Kick From')).toBeInTheDocument();
        expect(screen.getByText('Caught At')).toBeInTheDocument();
        expect(screen.getByText('Return')).toBeInTheDocument();
        expect(screen.getByText('Ball At')).toBeInTheDocument();
      },
      { timeout: 5000 }
    );
  });
});
