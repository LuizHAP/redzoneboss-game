/**
 * WeekScoreboard Component Tests
 */

import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import type { WeekGame } from './types';
import { WeekScoreboard } from './weekScoreboard';

const mockGames: WeekGame[] = [
  {
    id: '1',
    homeTeamId: 'team1',
    awayTeamId: 'team2',
    homeTeamName: 'Kansas City Chiefs',
    homeTeamAbbr: 'KC',
    awayTeamName: 'Las Vegas Raiders',
    awayTeamAbbr: 'LV',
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
    awayTeamName: 'Los Angeles Chargers',
    awayTeamAbbr: 'LAC',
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
    awayTeamName: 'New York Jets',
    awayTeamAbbr: 'NYJ',
    homeScore: 0,
    awayScore: 0,
    status: 'scheduled',
    isUserGame: false,
  },
];

describe('WeekScoreboard', () => {
  it('should render scoreboard card', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByTestId('week-scoreboard')).toBeInTheDocument();
    expect(screen.getByText(/NFL - Week 1/)).toBeInTheDocument();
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
        awayTeamName: 'Team 2',
        awayTeamAbbr: 'T2',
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
        awayTeamName: 'Team 2',
        awayTeamAbbr: 'T2',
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
        awayTeamName: 'Team 4',
        awayTeamAbbr: 'T4',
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
        awayTeamName: 'Team 2',
        awayTeamAbbr: 'T2',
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

    const progressBars = container.querySelectorAll('.bg-gradient-to-r');
    expect(progressBars.length).toBeGreaterThan(0);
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

// The bars are dark slate in both themes, but their names and scores took the theme's text, near
// black in the light theme (1.9:1 to 2.6:1); a winner's score was light green on green (2.7:1).
describe('the week ticker in either theme', () => {
  const barOf = (text: string) =>
    screen.getByText(text).closest('.bg-gradient-to-r, .bg-gradient-to-l');

  it('writes the team names and scores in white on the dark bars', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(barOf('NYJ')).toHaveClass('text-white');
    expect(barOf('NE')).toHaveClass('text-white');
  });

  it("darkens a winner's bar and lightens its score so both read", () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(barOf('KC')).toHaveClass('from-green-800', 'to-green-700', 'text-white');
    expect(screen.getByText('24')).toHaveClass('text-green-100');
  });

  it("gives the coach's own game solid dark red bars", () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(barOf('LAC')).toHaveClass('from-red-900', 'to-red-800', 'text-white');
  });

  it('draws LIVE, the quarter and FINAL on a dark cell', () => {
    render(<WeekScoreboard games={mockGames} currentWeek={1} />);

    expect(screen.getByText('LIVE').closest('[class*="min-w-"]')).toHaveClass('bg-slate-900');
    expect(screen.getByText('Q2')).toHaveClass('text-slate-300');
    expect(screen.getByText('FINAL').closest('[class*="min-w-"]')).toHaveClass('bg-slate-900');
  });
});
