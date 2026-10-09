import type { HubGame, HubSeason } from '@endzone/shared/types/hub';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';

import type { WeekGameCardProps } from './types';
import { WeekGameCard } from './weekGameCard';

import {
  makeHubGame,
  makeHubSnapshot,
  weekEightGame,
  weekSevenGame,
} from '@/__tests__/mocks/hubSnapshot';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

function renderCard(overrides: Partial<WeekGameCardProps> = {}) {
  const snapshot = makeHubSnapshot();
  const props: WeekGameCardProps = {
    weekCard: snapshot.weekCard!,
    team: snapshot.team,
    season: snapshot.season!,
    record: snapshot.record,
    onOpenGame: vi.fn(),
    onAdvance: vi.fn(),
    isAdvancing: false,
    advanceMessage: '',
    failure: null,
    ...overrides,
  };
  render(<WeekGameCard {...props} />);
  return props;
}

function sideOf(label: 'Home' | 'Away') {
  return within(screen.getByTestId('week-game-card')).getByText(label).parentElement!;
}

describe('WeekGameCard', () => {
  describe('game day', () => {
    it('shows the matchup, both records, both strengths and the division position', () => {
      renderCard();

      const card = screen.getByTestId('week-game-card');
      expect(card).toHaveAttribute('data-state', 'gameDay');
      expect(within(card).getByText('Week 7')).toBeInTheDocument();
      expect(within(card).getByText('Sun Oct 18')).toBeInTheDocument();
      expect(within(card).getByText('Game day')).toBeInTheDocument();
      expect(sideOf('Home')).toHaveTextContent('Packers');
      expect(sideOf('Home')).toHaveTextContent('3-3-0');
      expect(sideOf('Away')).toHaveTextContent('Saints');
      expect(sideOf('Away')).toHaveTextContent('2-4-0');
      expect(within(card).getByText('74')).toBeInTheDocument();
      expect(within(card).getByText('71')).toBeInTheDocument();
      expect(within(card).getByText('2nd in NFC North')).toBeInTheDocument();
    });

    it('names the team with the stronger starters and by how much', () => {
      renderCard();

      expect(screen.getByText('OVR edge: GB +3')).toBeInTheDocument();
    });

    it('calls an even matchup even', () => {
      renderCard({
        weekCard: {
          state: 'gameDay',
          game: weekSevenGame,
          nextGame: null,
          strength: { home: 72, away: 72 },
        },
      });

      expect(screen.getByText('OVR edge: Even')).toBeInTheDocument();
    });

    it('puts the team under Away when it plays away', () => {
      renderCard({
        weekCard: {
          state: 'gameDay',
          game: weekEightGame,
          nextGame: null,
          strength: { home: 70, away: 74 },
        },
      });

      expect(sideOf('Away')).toHaveTextContent('Packers');
      expect(sideOf('Home')).toHaveTextContent('Bears');
      expect(screen.getByText('OVR edge: GB +4')).toBeInTheDocument();
    });

    it('opens the game on Play', async () => {
      const user = userEvent.setup();
      const { onOpenGame } = renderCard();

      await user.click(screen.getByRole('button', { name: 'Play' }));

      expect(onOpenGame).toHaveBeenCalledWith(weekSevenGame.id);
    });
  });

  describe('in progress', () => {
    const inProgress = {
      state: 'inProgress' as const,
      game: { ...weekSevenGame, status: 'in_progress' as const },
      nextGame: weekEightGame,
      strength: { home: 74, away: 71 },
    };

    it('marks the game live and offers Resume instead of Play', () => {
      renderCard({ weekCard: inProgress });

      const card = screen.getByTestId('week-game-card');
      expect(card).toHaveAttribute('data-state', 'inProgress');
      expect(within(card).getByText('Live')).toBeInTheDocument();
      expect(within(card).queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
    });

    it('reopens the same game on Resume', async () => {
      const user = userEvent.setup();
      const { onOpenGame } = renderCard({ weekCard: inProgress });

      await user.click(screen.getByRole('button', { name: 'Resume' }));

      expect(onOpenGame).toHaveBeenCalledWith(weekSevenGame.id);
    });
  });

  describe('week done', () => {
    const weekDone = (game: HubGame | null, nextGame: HubGame | null = weekEightGame) => ({
      weekCard: { state: 'weekDone' as const, game, nextGame, strength: null },
    });

    it.each([
      [
        'a home win',
        makeHubGame(7, 'GB', 'NO', 'completed', [27, 20]),
        'Packers beat the Saints 27–20',
      ],
      [
        'an away loss',
        makeHubGame(7, 'CHI', 'GB', 'completed', [24, 17]),
        'Packers lost to the Bears 17–24',
      ],
      ['a tie', makeHubGame(7, 'GB', 'NO', 'completed', [21, 21]), 'Packers and Saints tied 21–21'],
    ])('tells %s with the team score first', (_, game, sentence) => {
      renderCard(weekDone(game));

      const card = screen.getByTestId('week-game-card');
      expect(card).toHaveAttribute('data-state', 'weekDone');
      expect(within(card).getAllByText('Final')).toHaveLength(2);
      expect(within(card).getByText(sentence)).toBeInTheDocument();
      expect(within(card).getByText('Record now 3-3-0')).toBeInTheDocument();
    });

    it('shows the final score of each side', () => {
      renderCard(weekDone(makeHubGame(7, 'GB', 'NO', 'completed', [27, 20])));

      expect(screen.getByText('20')).toBeInTheDocument();
      expect(screen.getByText('27')).toBeInTheDocument();
    });

    it('shows a bye week', () => {
      renderCard(weekDone(null));

      const card = screen.getByTestId('week-game-card');
      expect(within(card).getByText('Bye week')).toBeInTheDocument();
      expect(within(card).getByText('No game scheduled')).toBeInTheDocument();
      expect(
        within(card).getByText('Green Bay is off in Week 7. The rest of the league plays on.')
      ).toBeInTheDocument();
    });

    it('shows the next game with the opponent record and the date', () => {
      renderCard(weekDone(null));

      const upNext = screen.getByText('Up next').parentElement!;
      expect(upNext).toHaveTextContent('@ Chicago Bears');
      expect(upNext).toHaveTextContent('1-5-0');
      expect(upNext).toHaveTextContent('Week 8 · Mon Oct 19');
    });

    it('shows no next line without a next game', () => {
      renderCard(weekDone(makeHubGame(16, 'GB', 'NO', 'completed', [27, 20]), null));

      expect(screen.queryByText('Up next')).not.toBeInTheDocument();
    });

    it('advances to the next week', async () => {
      const user = userEvent.setup();
      const { onAdvance } = renderCard(weekDone(null));

      const button = screen.getByTestId('hq-advance-button');
      expect(button).toHaveTextContent('Advance to week 8');
      await user.click(button);

      expect(onAdvance).toHaveBeenCalledTimes(1);
    });

    it('is disabled and shows the progress while advancing', () => {
      renderCard({
        ...weekDone(null),
        isAdvancing: true,
        advanceMessage: 'Simulating remaining games (3/15)...',
      });

      const button = screen.getByTestId('hq-advance-button');
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent('Simulating remaining games (3/15)...');
    });

    it('explains a failure and tries again', async () => {
      const user = userEvent.setup();
      const { onAdvance } = renderCard({
        ...weekDone(null),
        failure: 'Cannot advance past week 7: 1 game(s) of that week are not completed.',
      });

      expect(screen.getByText('The week did not advance.')).toBeInTheDocument();
      expect(
        screen.getByText('Cannot advance past week 7: 1 game(s) of that week are not completed.')
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Try again' }));

      expect(onAdvance).toHaveBeenCalledTimes(1);
    });
  });

  describe('no games', () => {
    const noGames = { state: 'noGames' as const, game: null, nextGame: null, strength: null };
    const withStatus = (status: HubSeason['status']) => ({
      ...makeHubSnapshot().season!,
      status,
    });

    it('says the regular season is complete, with the final record, position and a link to the schedule', () => {
      renderCard({ weekCard: noGames });

      const card = screen.getByTestId('week-game-card');
      expect(card).toHaveAttribute('data-state', 'noGames');
      expect(within(card).getByText('2026 Regular Season')).toBeInTheDocument();
      expect(within(card).getByText('Regular season complete')).toBeInTheDocument();
      expect(
        within(card).getByText(
          "Green Bay finished 3-3-0, 2nd in the NFC North. The playoff bracket hasn't been generated yet."
        )
      ).toBeInTheDocument();
      expect(within(card).getByRole('link', { name: 'View schedule' })).toHaveAttribute(
        'href',
        '/schedule'
      );
    });

    it.each([
      ['playoffs', 'Season over'],
      ['completed', 'Season complete'],
    ] as const)('drops the bracket line once the season is in the %s', (status, title) => {
      renderCard({ weekCard: noGames, season: withStatus(status) });

      expect(screen.getByText(title)).toBeInTheDocument();
      expect(
        screen.getByText('Green Bay finished 3-3-0, 2nd in the NFC North.')
      ).toBeInTheDocument();
    });
  });
});
