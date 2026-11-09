import type { HubWeekRecap } from '@endzone/shared/types/hub';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { WeekRecap } from './weekRecap';

import { makeHubGame } from '@game/__tests__/mocks/hubSnapshot';
import { makeNewsItem } from '@game/__tests__/mocks/newsItems';

const own = makeHubGame(7, 'GB', 'CHI', 'completed', [27, 20]);
const others = [
  makeHubGame(7, 'DET', 'MIN', 'completed', [17, 24]),
  makeHubGame(7, 'DAL', 'NYG', 'completed', [31, 10]),
];

function recap(overrides: Partial<HubWeekRecap> = {}): HubWeekRecap {
  return {
    week: 7,
    playoffRound: null,
    teamGame: own,
    offReason: null,
    games: others,
    highlights: [],
    ...overrides,
  };
}

function show(value: HubWeekRecap, onContinue = vi.fn()) {
  render(<WeekRecap recap={value} teamId="team-gb" open onContinue={onContinue} />);
  return onContinue;
}

describe('WeekRecap', () => {
  it("titles the week and shows the team's result before every other score", () => {
    show(recap());

    const dialog = screen.getByRole('dialog', { name: 'Week 7 final' });
    expect(within(dialog).getByText('W')).toBeInTheDocument();
    expect(within(dialog).getByText('27–20')).toBeInTheDocument();
    expect(within(dialog).getByText('vs')).toBeInTheDocument();
    expect(within(dialog).getByText('Chicago Bears')).toBeInTheDocument();
    const rows = within(screen.getByRole('list', { name: 'Around the league' })).getAllByRole(
      'listitem'
    );
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('DET')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('24')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('31')).toBeInTheDocument();
  });

  it('puts the team score first on the road', () => {
    show(recap({ teamGame: makeHubGame(7, 'CHI', 'GB', 'completed', [27, 20]) }));

    expect(screen.getByText('L')).toBeInTheDocument();
    expect(screen.getByText('20–27')).toBeInTheDocument();
    expect(screen.getByText('@')).toBeInTheDocument();
  });

  it.each([
    ['bye', 'Bye week'],
    ['firstRoundBye', 'First-round bye'],
    ['eliminated', 'Eliminated'],
    ['outOfPlayoffs', 'Out of the playoffs'],
  ] as const)('says %s in place of the result', (offReason, text) => {
    show(recap({ teamGame: null, offReason }));

    expect(screen.getByText(text)).toBeInTheDocument();
    expect(screen.queryByText('vs')).not.toBeInTheDocument();
  });

  it.each([
    ['wild_card', 'Wild Card final'],
    ['divisional', 'Divisional final'],
    ['conference', 'Conference final'],
    ['super_bowl', 'Super Bowl final'],
  ] as const)('titles the %s round', (playoffRound, title) => {
    show(recap({ week: 18, playoffRound }));

    expect(screen.getByRole('dialog', { name: title })).toBeInTheDocument();
  });

  it('leaves the list out when the team played the only game of the round', () => {
    show(recap({ playoffRound: 'super_bowl', games: [] }));

    expect(screen.queryByRole('list', { name: 'Around the league' })).not.toBeInTheDocument();
  });

  it('continues from the button and from Escape', async () => {
    const user = userEvent.setup();
    const onContinue = show(recap());

    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await user.keyboard('{Escape}');

    expect(onContinue).toHaveBeenCalledTimes(2);
  });

  it('puts the highlights above the results, and shows none without them', () => {
    const { unmount } = render(
      <WeekRecap
        recap={recap({ highlights: [makeNewsItem({ title: 'A rout', importance: 3 })] })}
        teamId="team-gb"
        open
        onContinue={vi.fn()}
      />
    );

    const highlights = screen.getByRole('list', { name: 'Week highlights' });
    const results = screen.getByRole('list', { name: 'Around the league' });
    expect(
      highlights.compareDocumentPosition(results) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    unmount();

    show(recap());

    expect(screen.queryByRole('list', { name: 'Week highlights' })).not.toBeInTheDocument();
  });
});
