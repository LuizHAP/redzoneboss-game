/**
 * WeekScoreboard Component Tests
 */

import { act, render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import type { WeekGame } from './types';
import { WeekScoreboard } from './weekScoreboard';

import { teamMarkForTest } from '@game/__tests__/utils/teamMarkForTest';

const mockGames: WeekGame[] = [
  {
    id: '1',
    homeTeamId: 'team1',
    awayTeamId: 'team2',
    homeTeamName: 'Kansas City Chiefs',
    homeTeamAbbr: 'KC',
    homeTeam: teamMarkForTest('KC'),
    awayTeamName: 'Las Vegas Raiders',
    awayTeamAbbr: 'LV',
    awayTeam: teamMarkForTest('LV'),
    homeScore: 24,
    awayScore: 21,
    status: 'completed',
    isUserGame: false,
  },
  {
    id: '2',
    homeTeamId: 'team3',
    awayTeamId: 'team4',
    homeTeamName: 'Denver Broncos',
    homeTeamAbbr: 'DEN',
    homeTeam: teamMarkForTest('DEN'),
    awayTeamName: 'Los Angeles Chargers',
    awayTeamAbbr: 'LAC',
    awayTeam: teamMarkForTest('LAC'),
    homeScore: 14,
    awayScore: 10,
    status: 'in_progress',
    quarter: 2,
    timeRemaining: 450,
    isUserGame: true,
    lastScoringTeam: 'home',
  },
  {
    id: '3',
    homeTeamId: 'team5',
    awayTeamId: 'team6',
    homeTeamName: 'New England Patriots',
    homeTeamAbbr: 'NE',
    homeTeam: teamMarkForTest('NE'),
    awayTeamName: 'New York Jets',
    awayTeamAbbr: 'NYJ',
    awayTeam: teamMarkForTest('NYJ'),
    homeScore: 0,
    awayScore: 0,
    status: 'scheduled',
    isUserGame: false,
  },
];

describe('WeekScoreboard', () => {
  it("shows each team's logo next to its abbreviation, and the box for a team without one", () => {
    const [first] = mockGames;
    const game: WeekGame = {
      ...first!,
      homeTeam: teamMarkForTest('KC', '/logos/kc.png'),
      awayTeam: teamMarkForTest('LV', null),
    };

    render(<WeekScoreboard games={[game]} currentWeek={1} />);

    const logo = screen.getByRole('img', { name: 'KC Team' });
    expect(logo.tagName).toBe('IMG');
    expect(screen.getByRole('img', { name: 'LV Team' }).tagName).not.toBe('IMG');
    expect(screen.getByText('KC')).toBeInTheDocument();
    expect(screen.getByText('LV')).toBeInTheDocument();
  });

  it('should render scoreboard card', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByTestId('week-scoreboard')).toBeInTheDocument();
    expect(screen.getByText('NFL · WEEK 1')).toBeInTheDocument();
  });

  it('should display all games', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('KC')).toBeInTheDocument();
    expect(screen.getByText('LV')).toBeInTheDocument();
    expect(screen.getByText('DEN')).toBeInTheDocument();
    expect(screen.getByText('LAC')).toBeInTheDocument();
    expect(screen.getByText('NE')).toBeInTheDocument();
    expect(screen.getByText('NYJ')).toBeInTheDocument();
  });

  it('should display scores for completed games', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('21')).toBeInTheDocument();
  });

  it('should display LIVE indicator for in-progress games', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('LIVE')).toBeInTheDocument();
    expect(screen.getByText('Q2')).toBeInTheDocument();
  });

  it('should display live games count in header', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('1 LIVE')).toBeInTheDocument();
  });

  it('should display FINAL for completed games', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('FINAL')).toBeInTheDocument();
  });

  it('should not display scores for scheduled games', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    // NE team should be visible but scores should not be displayed for scheduled game
    expect(screen.getByText('NE')).toBeInTheDocument();
    expect(screen.getByText('NYJ')).toBeInTheDocument();
  });

  it('should highlight user game', () => {
    const { container } = render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    const userGameElements = container.querySelectorAll('.ring-2');
    expect(userGameElements.length).toBeGreaterThan(0);
  });

  it('should display football icon for last scoring team', () => {
    const { container } = render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    const footballIcons = container.querySelectorAll('.animate-pulse');
    expect(footballIcons.length).toBeGreaterThan(0);
  });

  it('should show empty state when no games', () => {
    render(<WeekScoreboard games={[]} currentWeek={1} />);

    expect(screen.getByText('No other games this week')).toBeInTheDocument();
  });

  it('should display waiting message when all games scheduled', () => {
    const scheduledGames: WeekGame[] = [
      {
        id: '1',
        homeTeamId: 'team1',
        awayTeamId: 'team2',
        homeTeamName: 'Team 1',
        homeTeamAbbr: 'T1',
        homeTeam: teamMarkForTest('T1'),
        awayTeamName: 'Team 2',
        awayTeamAbbr: 'T2',
        awayTeam: teamMarkForTest('T2'),
        homeScore: 0,
        awayScore: 0,
        status: 'scheduled',
        isUserGame: false,
      },
    ];

    render(<WeekScoreboard games={scheduledGames} currentWeek={1} />);

    expect(screen.getByText(/Games will update as they progress/)).toBeInTheDocument();
  });

  it('should render multiple live games indicator', () => {
    const multipleLiveGames: WeekGame[] = [
      {
        id: '1',
        homeTeamId: 'team1',
        awayTeamId: 'team2',
        homeTeamName: 'Team 1',
        homeTeamAbbr: 'T1',
        homeTeam: teamMarkForTest('T1'),
        awayTeamName: 'Team 2',
        awayTeamAbbr: 'T2',
        awayTeam: teamMarkForTest('T2'),
        homeScore: 10,
        awayScore: 7,
        status: 'in_progress',
        quarter: 1,
        timeRemaining: 600,
        isUserGame: false,
      },
      {
        id: '2',
        homeTeamId: 'team3',
        awayTeamId: 'team4',
        homeTeamName: 'Team 3',
        homeTeamAbbr: 'T3',
        homeTeam: teamMarkForTest('T3'),
        awayTeamName: 'Team 4',
        awayTeamAbbr: 'T4',
        awayTeam: teamMarkForTest('T4'),
        homeScore: 14,
        awayScore: 10,
        status: 'in_progress',
        quarter: 2,
        timeRemaining: 450,
        isUserGame: false,
      },
    ];

    render(<WeekScoreboard games={multipleLiveGames} currentWeek={1} />);

    expect(screen.getByText('2 LIVE')).toBeInTheDocument();
  });

  it('should apply custom className', () => {
    const { container } = render(
      <WeekScoreboard games={mockGames} currentWeek={1} className="custom-class" />
    );

    const card = container.querySelector('.custom-class');
    expect(card).toBeInTheDocument();
  });

  it('should display correct quarter for live game', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('Q2')).toBeInTheDocument();
  });

  it('should handle game with away team as last scorer', () => {
    const awayLastScoreGame: WeekGame[] = [
      {
        id: '1',
        homeTeamId: 'team1',
        awayTeamId: 'team2',
        homeTeamName: 'Team 1',
        homeTeamAbbr: 'T1',
        homeTeam: teamMarkForTest('T1'),
        awayTeamName: 'Team 2',
        awayTeamAbbr: 'T2',
        awayTeam: teamMarkForTest('T2'),
        homeScore: 10,
        awayScore: 14,
        status: 'in_progress',
        quarter: 3,
        timeRemaining: 300,
        isUserGame: false,
        lastScoringTeam: 'away',
      },
    ];

    const { container } = render(<WeekScoreboard games={awayLastScoreGame} currentWeek={1} />);

    const footballIcons = container.querySelectorAll('.animate-pulse');
    expect(footballIcons.length).toBeGreaterThan(0);
  });

  it('should display game progress bar for live games', () => {
    const { container } = render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(container.querySelectorAll('[data-testid="week-game-progress"]').length).toBeGreaterThan(
      0
    );
  });

  // Only the score of the other games reached the screen.
  it('shows the latest highlight of a game being played, for the team that made it', () => {
    render(
      <WeekScoreboard
        currentWeek={3}
        games={[
          {
            ...mockGames[0]!,
            status: 'in_progress',
            quarter: 3,
            lastHighlight: {
              kind: 'interception',
              label: 'PICK SIX',
              team: 'away',
              quarter: 3,
              time: '4:20',
            },
          },
          {
            ...mockGames[0]!,
            id: 'final',
            status: 'completed',
            lastHighlight: {
              kind: 'touchdown',
              label: 'TOUCHDOWN',
              team: 'home',
              quarter: 4,
              time: '0:30',
            },
          },
        ]}
      />
    );

    expect(screen.getAllByTestId('game-highlight')).toHaveLength(1);
    expect(screen.getByTestId('game-highlight')).toHaveTextContent('LVPICK SIXQ3 4:20');
  });
});

// The bars were slate grey with their own green and red under the broadcast; they take the
// broadcast's colors now, read in both themes through its tokens
describe('the week ticker in the broadcast colors', () => {
  const rowOf = (text: string) => screen.getByText(text).closest('[class*="grid-cols"]');

  it("sets every game on the broadcast's surface, in its ink", () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(rowOf('NYJ')).toHaveClass('bg-broadcast-surface', 'text-broadcast-ink');
    expect(rowOf('NE')).toHaveClass('bg-broadcast-surface', 'text-broadcast-ink');
  });

  it("marks a winner's score in amber", () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('24')).toHaveClass('text-broadcast-amber');
  });

  it("rings the coach's own game in the live red", () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(rowOf('LAC')).toHaveClass('ring-2', 'ring-broadcast-live');
  });

  it('writes LIVE in the live red, the quarter muted and FINAL in amber', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('LIVE').parentElement).toHaveClass('text-broadcast-live');
    expect(screen.getByText('Q2')).toHaveClass('text-broadcast-muted');
    expect(screen.getByText('FINAL')).toHaveClass('text-broadcast-amber');
  });

  it('enlarges a score for a second when it changes, then settles', () => {
    vi.useFakeTimers();
    try {
      const { rerender } = render(<WeekScoreboard games={mockGames} currentWeek={1} />);
      expect(screen.getByText('14')).not.toHaveClass('scale-125');

      const scored = mockGames.map((g) => (g.id === '2' ? { ...g, homeScore: 21 } : g));
      rerender(<WeekScoreboard games={scored} currentWeek={1} />);
      expect(
        screen.getByText('21', { selector: 'span.tabular-nums.scale-125' })
      ).toBeInTheDocument();
      expect(screen.getByText('10')).not.toHaveClass('scale-125');

      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(screen.getAllByText('21').some((e) => e.classList.contains('scale-125'))).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
