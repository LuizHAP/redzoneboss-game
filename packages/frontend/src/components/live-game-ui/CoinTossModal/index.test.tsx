/**
 * CoinTossModal Component Tests
 *
 * Unit tests for the CoinTossModal component to ensure the coin animation
 * and result display accurately reflect the actual coin toss outcome.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { CoinTossModal } from './index';
import type { TeamInfo } from '@/lib/gamePlay';

// Mock teams for testing
const mockHomeTeam: TeamInfo = {
  id: 'home-team',
  name: 'Eagles',
  city: 'Philadelphia',
  abbreviation: 'PHI',
  primaryColor: '#004C54',
  secondaryColor: '#A5ACAF',
  logoUrl: 'https://example.com/logo.png',
};

const mockAwayTeam: TeamInfo = {
  id: 'away-team',
  name: 'Cowboys',
  city: 'Dallas',
  abbreviation: 'DAL',
  primaryColor: '#003594',
  secondaryColor: '#869397',
  logoUrl: 'https://example.com/logo2.png',
};

const mockCoinTossResult = {
  winningTeamId: 'home-team',
  homeWins: true,
  decision: 'receive' as const,
  receivingTeamId: 'home-team',
  kickingTeamId: 'away-team',
};

describe('CoinTossModal Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock Math.random to ensure consistent test results
    vi.spyOn(Math, 'random').mockReturnValue(0.3); // Will result in 'heads'
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Coin Toss Logic Validation', () => {
    it('should display the correct coin result matching the actual outcome when heads', async () => {
      // Mock Math.random to return 0.3, which will result in 'heads'
      vi.mocked(Math.random).mockReturnValue(0.3);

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

      // Click HEADS (user calls heads)
      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      // Wait for the flipping animation and result to show
      await waitFor(() => {
        expect(screen.getByText(/the coin is in the air/i)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Wait for the result phase
      await waitFor(() => {
        expect(screen.getByText(/wins the toss/i)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Verify the coin shows heads (since Math.random returned 0.3 < 0.5)
      const resultText = screen.getByText(/result:/i);
      expect(resultText).toHaveTextContent(/heads/);

      // Verify the user won the toss (called HEADS, got HEADS)
      expect(screen.getByText(/you won the toss/i)).toBeInTheDocument();
    });

    it('should display the correct coin result matching the actual outcome when tails', async () => {
      // Mock Math.random to return 0.7, which will result in 'tails'
      vi.mocked(Math.random).mockReturnValue(0.7);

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

      // Click HEADS (user calls heads)
      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      // Wait for the result phase
      await waitFor(() => {
        expect(screen.getByText(/wins the toss/i)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Verify the coin shows tails (since Math.random returned 0.7 > 0.5)
      const resultText = screen.getByText(/result:/i);
      expect(resultText).toHaveTextContent(/tails/);

      // Verify the user lost the toss (called HEADS, got TAILS)
      expect(screen.getByText(/opponent won the toss/i)).toBeInTheDocument();
    });
  });

  describe('Coin Animation Consistency', () => {
    it('should show flipping animation during coin toss', async () => {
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

      // Click HEADS to start toss
      fireEvent.click(screen.getByRole('button', { name: /heads/i }));

      // Should show flipping animation
      expect(screen.getByText(/the coin is in the air/i)).toBeInTheDocument();

      // Wait for animation to complete and result to show
      await waitFor(() => {
        expect(screen.getByText(/wins the toss/i)).toBeInTheDocument();
      }, { timeout: 3000 });
    });

    it('should display result text matching the coin animation', async () => {
      vi.mocked(Math.random).mockReturnValue(0.3); // heads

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

      await waitFor(() => {
        expect(screen.getByText(/wins the toss/i)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Both the text and the coin animation should show the same result
      const resultText = screen.getByText(/result:/i);
      expect(resultText).toHaveTextContent(/heads/);
    });
  });

  describe('Result Display Validation', () => {
    it('should show correct winner information in result phase', async () => {
      vi.mocked(Math.random).mockReturnValue(0.3); // heads, user wins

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

      await waitFor(() => {
        expect(screen.getByText(/wins the toss/i)).toBeInTheDocument();
      }, { timeout: 3000 });

      // Should show Philadelphia Eagles (user team) won
      expect(screen.getByText(/Philadelphia Eagles wins the toss/i)).toBeInTheDocument();
    });

    it('should handle pre-existing result correctly', () => {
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

      // Should show final result directly
      expect(screen.getByText(/Philadelphia Eagles wins the toss/i)).toBeInTheDocument();
      expect(screen.getByText(/elects to/)).toBeInTheDocument();
      expect(screen.getByText(/RECEIVE/)).toBeInTheDocument();
      expect(screen.getByText(/continue to kickoff/i)).toBeInTheDocument();
    });
  });
});