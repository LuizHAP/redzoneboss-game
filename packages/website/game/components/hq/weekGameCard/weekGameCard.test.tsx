import type { HubGame, HubSeason } from '@endzone/shared/types/hub';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';

import type { WeekGameCardProps } from './types';
import { WeekGameCard } from './weekGameCard';

import { makeSeasonResult } from '@game/__tests__/mocks/hubSeasonResult';
import {
  makeHubGame,
  makeHubSnapshot,
  weekEightGame,
  weekSevenGame,
} from '@game/__tests__/mocks/hubSnapshot';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/leagues/setReady', () => ({ setReady: vi.fn() }));

const startNextSeason = vi.fn();
vi.mock('@game/server/actions/season/startNextSeason', () => ({
  startNextSeason: () => startNextSeason(),
}));

function renderCard(overrides: Partial<WeekGameCardProps> = {}) {
  const snapshot = makeHubSnapshot();
  const props: WeekGameCardProps = {
    weekCard: snapshot.weekCard!,
    team: snapshot.team,
    season: snapshot.season!,
    record: snapshot.record,
    lastResult: null,
    seasonResult: null,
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

function weekDoneCard() {
  return {
    weekCard: {
      state: 'weekDone' as const,
      game: makeHubGame(18, 'GB', 'NO', 'completed', [27, 20]),
      nextGame: null,
      strength: null,
      offWeek: null,
      advance: { week: 18, label: 'Advance to the Divisional round' },
    },
  };
}

function sideOf(label: 'Home' | 'Away') {
  return within(screen.getByTestId('week-game-card')).getByText(label).parentElement!;
}

describe('WeekGameCard', () => {
  describe('while the draft is open', () => {
    it('sends the coach to the draft instead of the game', async () => {
      const props = renderCard({ draftOpen: true });

      expect(screen.queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Draft first' }));
      expect(props.onOpenGame).toHaveBeenCalled();
    });
  });

  describe('game day', () => {
    it('shows the matchup, both records, both strengths and the division position', () => {
      renderCard();

      const card = screen.getByTestId('week-game-card');
      expect(card).toHaveAttribute('data-state', 'gameDay');
      expect(within(card).getByText('Week 7')).toBeInTheDocument();
      expect(within(card).getByText('Sun Oct 18 · 1:00 PM')).toBeInTheDocument();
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

    it('shows the kickoff time in the center and the stadium under the matchup', () => {
      renderCard({
        weekCard: {
          state: 'gameDay',
          game: {
            ...weekSevenGame,
            kickoff: { date: '2026-10-18', time: '4:25 PM' },
            matchup: { division: null, stadium: 'Lambeau Field' },
          },
          nextGame: null,
          strength: { home: 74, away: 71 },
          offWeek: null,
          advance: null,
        },
      });

      const card = screen.getByTestId('week-game-card');
      expect(within(card).getByText('4:25 PM')).toBeInTheDocument();
      expect(within(card).getByText('Lambeau Field')).toBeInTheDocument();
      expect(within(card).queryByText(/In division/)).not.toBeInTheDocument();
    });

    it('tags a divisional game with its division', () => {
      renderCard({
        weekCard: {
          state: 'gameDay',
          game: {
            ...weekSevenGame,
            matchup: { division: 'NFC North', stadium: null },
          },
          nextGame: null,
          strength: { home: 74, away: 71 },
          offWeek: null,
          advance: null,
        },
      });

      expect(screen.getByText('In division · NFC North')).toBeInTheDocument();
    });

    it('calls an even matchup even', () => {
      renderCard({
        weekCard: {
          state: 'gameDay',
          game: weekSevenGame,
          nextGame: null,
          strength: { home: 72, away: 72 },
          offWeek: null,
          advance: null,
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
          offWeek: null,
          advance: null,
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
      offWeek: null,
      advance: null,
    };

    it('marks the game live and offers Resume instead of Play', () => {
      renderCard({ weekCard: inProgress });

      const card = screen.getByTestId('week-game-card');
      expect(card).toHaveAttribute('data-state', 'inProgress');
      expect(within(card).getByText('Live')).toBeInTheDocument();
      expect(within(card).queryByRole('button', { name: 'Play' })).not.toBeInTheDocument();
    });

    it('shows the quarter and clock in the center when the game has them', () => {
      renderCard({
        weekCard: {
          ...inProgress,
          game: { ...inProgress.game, live: { quarter: 3, clock: '9:30' } },
        },
      });

      const card = screen.getByTestId('week-game-card');
      expect(within(card).getByText('Q3 9:30')).toBeInTheDocument();
      expect(within(card).queryByText('1:00 PM')).not.toBeInTheDocument();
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
      weekCard: {
        state: 'weekDone' as const,
        game,
        nextGame,
        strength: null,
        offWeek: game === null ? ('bye' as const) : null,
        advance: { week: 7, label: 'Advance to week 8' },
      },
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
      expect(upNext).toHaveTextContent('Week 8 · Mon Oct 19 · 1:00 PM');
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
    const noGames = {
      state: 'noGames' as const,
      game: null,
      nextGame: null,
      strength: null,
      offWeek: null,
      advance: null,
    };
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
        within(card).getByText('Green Bay finished 3-3-0, 2nd in the NFC North.')
      ).toBeInTheDocument();
      expect(within(card).getByRole('link', { name: 'View schedule' })).toHaveAttribute(
        'href',
        '/play/schedule'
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

    // A season created but not started yet showed a Complete badge.
    it.each(['upcoming', 'preseason'] as const)(
      'says the season has not started while it is %s',
      (status) => {
        renderCard({ weekCard: noGames, season: withStatus(status) });

        const card = screen.getByTestId('week-game-card');
        expect(within(card).getByText('Not started')).toBeInTheDocument();
        expect(within(card).getByText('Season not started')).toBeInTheDocument();
        expect(within(card).queryByText('Complete')).not.toBeInTheDocument();
      }
    );
  });

  describe('weeks without a team game', () => {
    const offWeek = (
      reason: 'awaitingPlayoffs' | 'missedPlayoffs' | 'eliminated' | 'bye',
      label: string
    ) => ({
      state: 'weekDone' as const,
      game: null,
      nextGame: null,
      strength: null,
      offWeek: reason,
      advance: { week: 18, label },
    });
    const playoffs = { ...makeHubSnapshot().season!, status: 'playoffs' as const, totalWeeks: 17 };

    it('closes the regular season from its last, empty week', async () => {
      const user = userEvent.setup();
      const { onAdvance } = renderCard({
        weekCard: offWeek('awaitingPlayoffs', 'Start the playoffs'),
        season: { ...makeHubSnapshot().season!, currentWeek: 17, totalWeeks: 17 },
      });

      const card = screen.getByTestId('week-game-card');
      expect(within(card).getByText('Week 17')).toBeInTheDocument();
      expect(within(card).getByText('No game')).toBeInTheDocument();
      expect(within(card).getByText('Regular season over')).toBeInTheDocument();
      expect(
        within(card).getByText(
          'Green Bay finished 3-3-0, 2nd in the NFC North. Start the playoffs to lock in the seeds.'
        )
      ).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: /Start the playoffs/ }));
      expect(onAdvance).toHaveBeenCalledTimes(1);
    });

    it('lets a team out of the playoffs move the round on', () => {
      renderCard({
        weekCard: offWeek('missedPlayoffs', 'Advance to the Divisional round'),
        season: { ...playoffs, currentWeek: 18 },
      });

      const card = screen.getByTestId('week-game-card');
      expect(within(card).getByText('Wild Card round')).toBeInTheDocument();
      expect(within(card).getByText('Out')).toBeInTheDocument();
      expect(within(card).getByText('Missed the playoffs')).toBeInTheDocument();
      expect(
        within(card).getByText(
          'Green Bay finished 3-3-0, 2nd in the NFC North. The playoffs go on without you.'
        )
      ).toBeInTheDocument();
      expect(screen.getByTestId('hq-advance-button')).toHaveTextContent(
        'Advance to the Divisional round'
      );
    });

    it('names the loss that ended the season of an eliminated team', () => {
      const loss = {
        ...makeHubGame(19, 'GB', 'NO', 'completed', [20, 24]),
        playoffRound: 'divisional' as const,
      };
      renderCard({
        weekCard: offWeek('eliminated', 'Advance to the Super Bowl'),
        season: { ...playoffs, currentWeek: 20 },
        lastResult: loss,
      });

      const card = screen.getByTestId('week-game-card');
      expect(within(card).getByText('Conference Championships')).toBeInTheDocument();
      expect(within(card).getByText('Eliminated')).toBeInTheDocument();
      expect(within(card).getByText('Season over')).toBeInTheDocument();
      expect(
        within(card).getByText(
          'Green Bay lost 20-24 to the Saints in the Divisional round. The playoffs go on.'
        )
      ).toBeInTheDocument();
    });

    it('rests the 1 seed through the Wild Card round', () => {
      renderCard({
        weekCard: offWeek('bye', 'Advance to the Divisional round'),
        season: { ...playoffs, currentWeek: 18 },
      });

      expect(
        screen.getByText(
          'Green Bay rests through the Wild Card round as the 1 seed. The rest of the playoffs go on.'
        )
      ).toBeInTheDocument();
    });
  });

  describe('a playoff game', () => {
    it('names the round, shows the seeds and what the game is worth', () => {
      const game = makeHubGame(18, 'GB', 'NO');
      const playoffGame = {
        ...game,
        playoffRound: 'wild_card' as const,
        home: { ...game.home, seed: 2 },
        away: { ...game.away, seed: 7 },
      };
      renderCard({
        weekCard: {
          state: 'gameDay',
          game: playoffGame,
          nextGame: null,
          strength: { home: 82, away: 77 },
          offWeek: null,
          advance: null,
        },
      });

      const card = screen.getByTestId('week-game-card');
      expect(within(card).getByText('Wild Card round')).toBeInTheDocument();
      expect(within(card).getByText('Home · #2 seed')).toBeInTheDocument();
      expect(within(card).getByText('Away · #7 seed')).toBeInTheDocument();
      expect(
        within(card).getByText('Win or go home · the winner plays in the Divisional round')
      ).toBeInTheDocument();
    });
  });

  describe('season complete', () => {
    const complete = {
      state: 'seasonComplete' as const,
      game: null,
      nextGame: null,
      strength: null,
      offWeek: null,
      advance: null,
    };
    const completed = { ...makeHubSnapshot().season!, status: 'completed' as const };

    it("crowns the champion with the Super Bowl score and the team's run", () => {
      renderCard({ weekCard: complete, season: completed, seasonResult: makeSeasonResult() });

      const card = screen.getByTestId('week-game-card');
      expect(card).toHaveAttribute('data-state', 'seasonComplete');
      expect(within(card).getByRole('heading', { name: 'Super Bowl' })).toBeInTheDocument();
      expect(within(card).getByText('Season complete')).toBeInTheDocument();
      expect(within(card).getByText('2026 champions')).toBeInTheDocument();
      expect(within(card).getByText('Green Bay Packers')).toBeInTheDocument();
      expect(within(card).getByText('GB 27 – 24 DET')).toBeInTheDocument();
      expect(
        within(card).getByText('Your run · 3-3-0, NFC #2 seed · Super Bowl champions')
      ).toBeInTheDocument();
      expect(within(card).getByText('W 31-17 vs SEA')).toBeInTheDocument();
      expect(within(card).getAllByRole('listitem')).toHaveLength(4);
    });

    it('starts the next season from the champion view, and says when it did not', async () => {
      const user = userEvent.setup();
      startNextSeason.mockResolvedValueOnce({
        ok: false,
        error: 'not_allowed',
        message: 'The season is not over yet',
      });
      renderCard({ weekCard: complete, season: completed, seasonResult: makeSeasonResult() });

      const button = screen.getByTestId('start-season-button');
      expect(button).toHaveTextContent('Start the 2027 season');
      await user.click(button);

      expect(startNextSeason).toHaveBeenCalledTimes(1);
      expect(await screen.findByRole('alert')).toHaveTextContent('The season is not over yet');
      expect(screen.getByTestId('start-season-button')).toHaveTextContent('Try again');
    });

    it('lets the player try again when the request itself fails', async () => {
      const user = userEvent.setup();
      startNextSeason.mockRejectedValueOnce(new Error('network'));
      renderCard({ weekCard: complete, season: completed, seasonResult: makeSeasonResult() });

      await user.click(screen.getByTestId('start-season-button'));

      expect(await screen.findByRole('alert')).toHaveTextContent('The new season did not start.');
      expect(screen.getByTestId('start-season-button')).toBeEnabled();
    });

    // A completed season with no recorded champion showed a Super Bowl header over the summary.
    it('heads a season with no recorded champion as the season, not the Super Bowl', () => {
      renderCard({ weekCard: complete, season: completed, seasonResult: null });

      const card = screen.getByTestId('week-game-card');
      expect(within(card).queryByRole('heading', { name: 'Super Bowl' })).not.toBeInTheDocument();
      expect(within(card).getByRole('heading', { name: 'Season' })).toBeInTheDocument();
    });

    it('tells a team that went out early where its season ended', () => {
      renderCard({ weekCard: complete, season: completed, seasonResult: makeSeasonResult(false) });

      expect(
        screen.getByText('Your season · 3-3-0, NFC #2 seed · Out in the Divisional round')
      ).toBeInTheDocument();
      expect(screen.getByText('L 20-24 vs NO')).toBeInTheDocument();
    });
  });

  describe('playoff choices', () => {
    const OUT = { simulateRest: true, watch: true };
    const out = (playoffChoices = OUT) => ({
      weekCard: {
        state: 'weekDone' as const,
        game: null,
        nextGame: null,
        strength: null,
        offWeek: 'missedPlayoffs' as const,
        advance: { week: 18, label: 'Advance to the Divisional round' },
        playoffChoices,
      },
    });
    const playoff = (overrides = {}) => ({
      playoff: {
        onSimulateRest: vi.fn(),
        onWatch: vi.fn(),
        onRetry: vi.fn(),
        isSimulating: false,
        progress: '',
        failure: null,
        ...overrides,
      },
    });
    const buttonNames = () => screen.getAllByRole('button').map((button) => button.textContent);

    it('offers simulating and watching the rest above the round-by-round advance', () => {
      renderCard({ ...out(), ...playoff() });

      expect(buttonNames()).toEqual([
        'Simulate the rest',
        'Watch the games',
        'Advance to the Divisional round',
      ]);
    });

    it('offers only watching to the 1 seed at rest', () => {
      renderCard({ ...out({ simulateRest: false, watch: true }), ...playoff() });

      expect(screen.queryByRole('button', { name: 'Simulate the rest' })).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Watch the games' })).toBeInTheDocument();
    });

    it('offers neither while the team is still playing', () => {
      renderCard({ ...weekDoneCard(), ...playoff() });

      expect(screen.queryByRole('button', { name: 'Simulate the rest' })).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Watch the games' })).not.toBeInTheDocument();
    });

    it('starts each choice and counts its use', async () => {
      const user = userEvent.setup();
      const { playoff: actions } = renderCard({ ...out(), ...playoff() });

      await user.click(screen.getByRole('button', { name: 'Simulate the rest' }));
      await user.click(screen.getByRole('button', { name: 'Watch the games' }));

      expect(actions?.onSimulateRest).toHaveBeenCalledOnce();
      expect(actions?.onWatch).toHaveBeenCalledOnce();
      expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'central.simulate_rest' });
      expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'central.watch_games' });
    });

    it('names the round being played and holds every button while the rest is simulated', () => {
      renderCard({
        ...out(),
        ...playoff({ isSimulating: true, progress: 'Playing the Wild Card round...' }),
      });

      expect(screen.getByText('Playing the Wild Card round...')).toBeInTheDocument();
      for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Advance to the Divisional round' })
      ).toBeDisabled();
    });

    it("holds the advance's Try again while the rest is simulated", () => {
      renderCard({
        ...out(),
        failure: 'Database down',
        ...playoff({ isSimulating: true, progress: 'Playing the Wild Card round...' }),
      });

      expect(screen.getByRole('button', { name: 'Try again' })).toBeDisabled();
    });

    it("holds the playoffs' Try again while a round-by-round advance runs", () => {
      renderCard({ ...out(), isAdvancing: true, ...playoff({ failure: 'Database down' }) });

      expect(
        within(screen.getByRole('alert')).getByRole('button', { name: 'Try again' })
      ).toBeDisabled();
    });

    it('says the playoffs stopped and tries again from there', async () => {
      const user = userEvent.setup();
      const { playoff: actions } = renderCard({
        ...out(),
        ...playoff({ failure: 'Database down' }),
      });

      const alert = screen.getByRole('alert');
      expect(alert).toHaveTextContent('The playoffs did not finish advancing.');
      expect(alert).toHaveTextContent('Database down');
      await user.click(within(alert).getByRole('button', { name: 'Try again' }));
      expect(actions?.onRetry).toHaveBeenCalledOnce();
    });
  });

  describe('in a friends league', () => {
    const league = {
      leagueId: 'l',
      groupId: 'g',
      week: 18,
      deadlineAt: null,
      seats: [{ username: 'ana', teamId: 'GB', you: true, ready: false, outOfPlayoffs: false }],
      own: { teamId: 'GB', ready: false, gameState: 'final' as const, againstHuman: false },
      lastClose: null,
      closing: false,
      champion: null,
      clubNames: { GB: 'Green Bay Packers' },
    };

    it('replaces the advance action with the league panel', () => {
      renderCard({ ...weekDoneCard(), league });

      expect(screen.getByTestId('league-week-card')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Advance to/ })).not.toBeInTheDocument();
    });

    it('leaves a solo career card unchanged', () => {
      renderCard(weekDoneCard());

      expect(screen.queryByTestId('league-week-card')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Advance to/ })).toBeInTheDocument();
    });
  });
});
