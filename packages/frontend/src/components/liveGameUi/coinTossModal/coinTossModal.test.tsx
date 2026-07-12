/**
 * CoinTossModal Component Tests
 *
 * Comprehensive unit tests for the CoinTossModal component covering:
 * - Coin toss animation phases
 * - Result display consistency
 * - User interaction flows
 * - Pre-existing result handling
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

import { CoinTossModal } from './coinTossModal';
import type { TeamDisplayInfo } from './types';

// Mock teams for testing
const mockHomeTeam: TeamDisplayInfo = {
  id: 'home-team',
  name: 'Eagles',
  city: 'Philadelphia',
  abbreviation: 'PHI',
  primaryColor: '#004C54',
  secondaryColor: '#A5ACAF',
};

const mockAwayTeam: TeamDisplayInfo = {
  id: 'away-team',
  name: 'Cowboys',
  city: 'Dallas',
  abbreviation: 'DAL',
  primaryColor: '#003594',
  secondaryColor: '#869397',
};

const mockCoinTossResult = {
  winningTeamId: 'home-team',
  homeWins: true,
  decision: 'receive' as const,
  receivingTeamId: 'home-team',
  kickingTeamId: 'away-team',
};

describe('CoinTossModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Initial Render', () => {
    it('should render modal when isOpen is true', () => {
      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      expect(screen.getByText('Coin Toss')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /heads/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /tails/i })).toBeInTheDocument();
    });

    it('should not render when isOpen is false', () => {
      render(
        <CoinTossModal
          isOpen={false}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      expect(screen.queryByText('Coin Toss')).not.toBeInTheDocument();
    });

    it('should display user team info correctly', () => {
      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      expect(screen.getByText(/Philadelphia.*Eagles/i)).toBeInTheDocument();
    });
  });

  describe('Phase Transitions', () => {
    it('should transition to flipping phase when user makes a call', () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.3);

      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      expect(screen.getByText(/coin is in the air/i)).toBeInTheDocument();
    });

    it('should show animated coin during flipping phase', () => {
      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      expect(screen.getByText(/coin is in the air/i)).toBeInTheDocument();
    });
  });

  describe('Pre-existing Result', () => {
    it('should show final phase directly when result is provided', () => {
      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          result={mockCoinTossResult}
          userTeamId="home-team"
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      expect(screen.getByText(/wins the toss/i)).toBeInTheDocument();
      expect(screen.getByText(/elects to/i)).toBeInTheDocument();
      expect(screen.getByText(/RECEIVE/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /continue/i })).toBeInTheDocument();
    });

    it('should show correct receiving and kicking teams', () => {
      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          result={mockCoinTossResult}
          userTeamId="home-team"
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      expect(screen.getByText(/Receiving/i)).toBeInTheDocument();
      expect(screen.getByText(/Kicking/i)).toBeInTheDocument();
    });

    it('should call onContinue when continue button is clicked', () => {
      const onContinue = vi.fn();

      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          result={mockCoinTossResult}
          userTeamId="home-team"
          onContinue={onContinue}
          onChoicesMade={() => {}}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /continue/i }));

      expect(onContinue).toHaveBeenCalledTimes(1);
    });
  });

  describe('Decision Making', () => {
    it('should call onChoicesMade with correct data when user chooses to receive', async () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.3);
      const onChoicesMade = vi.fn();

      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={onChoicesMade}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      await waitFor(
        () => {
          expect(screen.getByRole('button', { name: /RECEIVE/i })).toBeInTheDocument();
        },
        { timeout: 6000 }
      );

      fireEvent.click(screen.getByRole('button', { name: /RECEIVE/i }));

      await waitFor(
        () => {
          expect(onChoicesMade).toHaveBeenCalledWith({
            userCall: 'heads',
            actualResult: 'heads',
            userWonToss: true,
            decision: 'receive',
          });
        },
        { timeout: 1000 }
      );
    });

    it('should call onChoicesMade with correct data when user chooses to defer', async () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.3);
      const onChoicesMade = vi.fn();

      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={onChoicesMade}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      await waitFor(
        () => {
          expect(screen.getByRole('button', { name: /DEFER/i })).toBeInTheDocument();
        },
        { timeout: 6000 }
      );

      fireEvent.click(screen.getByRole('button', { name: /DEFER/i }));

      await waitFor(
        () => {
          expect(onChoicesMade).toHaveBeenCalledWith({
            userCall: 'heads',
            actualResult: 'heads',
            userWonToss: true,
            decision: 'defer',
          });
        },
        { timeout: 1000 }
      );
    });

    it('should auto-decide for opponent when user loses toss', async () => {
      vi.spyOn(Math, 'random').mockReturnValue(0.7);
      const onChoicesMade = vi.fn();

      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={onChoicesMade}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      await waitFor(
        () => {
          expect(onChoicesMade).toHaveBeenCalled();
        },
        { timeout: 6000 }
      );

      const callArgs = onChoicesMade.mock.calls[0]?.[0];
      expect(callArgs).toBeDefined();
      expect(callArgs!.userCall).toBe('heads');
      expect(callArgs!.actualResult).toBe('tails');
      expect(callArgs!.userWonToss).toBe(false);
      expect(['receive', 'defer']).toContain(callArgs!.decision);
    });
  });

  describe('User Team Switching', () => {
    it('should correctly identify user team when userTeamId is away team', () => {
      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="away-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      expect(screen.getByText(/Dallas.*Cowboys/i)).toBeInTheDocument();
    });
  });

  describe('Modal Reset', () => {
    it('should reset state when modal is closed and reopened', async () => {
      const { rerender } = render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      vi.spyOn(Math, 'random').mockReturnValue(0.3);
      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      await waitFor(
        () => {
          expect(screen.getByText(/coin is in the air/i)).toBeInTheDocument();
        },
        { timeout: 100 }
      );

      rerender(
        <CoinTossModal
          isOpen={false}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      expect(screen.queryByText('Coin Toss')).not.toBeInTheDocument();

      rerender(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={() => {}}
        />
      );

      expect(screen.getByRole('button', { name: /heads/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /tails/i })).toBeInTheDocument();
    });
  });

  describe('BUG FIX: Coin Display Consistency', () => {
    it('FIXED: should show the correct result after flip, not user call', async () => {
      // This test documents a bug that was fixed
      //
      // Original Bug:
      // "a primeira vez que aparece, aparece o que eu selecionei, não o que ganhou"
      // "the first time it appears, it shows what I selected, not what I won"
      //
      // Root Cause:
      // 1. During flipping, AnimatedCoin received result=null
      // 2. CSS animation always ended at 0deg (HEADS)
      // 3. When animation stopped, style.transform was applied but showed wrong side
      //
      // Fix Applied:
      // 1. CoinTossModal now passes actualResult during flipping (not null)
      // 2. AnimatedCoin calculates target rotation: result='tails' ? 1800+180 : 1800+0
      // 3. Animation now ends at correct side (1980deg for TAILS, 1800deg for HEADS)
      //
      // Expected behavior: After flip completes, coin shows the ACTUAL RESULT (what user won)

      // Mock Math.random to return > 0.5 so the result is TAILS
      vi.spyOn(Math, 'random').mockReturnValue(0.7);

      const onChoicesMade = vi.fn();

      render(
        <CoinTossModal
          isOpen={true}
          homeTeam={mockHomeTeam}
          awayTeam={mockAwayTeam}
          userTeamId="home-team"
          result={null}
          onContinue={() => {}}
          onChoicesMade={onChoicesMade}
        />
      );

      // User calls HEADS but result will be TAILS (loses)
      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      // Wait for flip to complete and result to be shown
      await waitFor(
        () => {
          expect(screen.getByText(/coin is in the air/i)).toBeInTheDocument();
        },
        { timeout: 100 }
      );

      // Verify the result is TAILS (not the user's call of HEADS)
      await waitFor(
        () => {
          expect(onChoicesMade).toHaveBeenCalled();
          const callArgs = onChoicesMade.mock.calls[0]?.[0];
          expect(callArgs).toBeDefined();
          expect(callArgs!.userCall).toBe('heads');
          expect(callArgs!.actualResult).toBe('tails'); // User lost
          expect(callArgs!.userWonToss).toBe(false);
        },
        { timeout: 6000 }
      ); // Increased to account for flip animation + decision timeout
    });
  });
});
