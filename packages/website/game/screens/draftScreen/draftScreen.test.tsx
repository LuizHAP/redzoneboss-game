import type { DraftPageData, DraftPickView } from '@endzone/shared/types/draft';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DraftScreen } from './draftScreen';

import { resetNavigation } from '@game/__tests__/mocks/nextNavigation';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const makeDraftPick = vi.fn();
const autoPick = vi.fn();
const passPick = vi.fn();
const simDraft = vi.fn();
vi.mock('@game/server/actions/draft/makeDraftPick', () => ({
  makeDraftPick: (input: unknown) => makeDraftPick(input),
}));
vi.mock('@game/server/actions/draft/autoPick', () => ({
  autoPick: (input: unknown) => autoPick(input),
}));
vi.mock('@game/server/actions/draft/passPick', () => ({
  passPick: (input: unknown) => passPick(input),
}));
vi.mock('@game/server/actions/draft/simDraft', () => ({
  simDraft: (input: unknown) => simDraft(input),
}));

const team = {
  id: 'team-gb',
  city: 'Green Bay',
  name: 'Packers',
  abbreviation: 'GB',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  logoUrl: null,
};
const other = {
  ...team,
  id: 'team-pit',
  city: 'Pittsburgh',
  name: 'Steelers',
  abbreviation: 'PIT',
};

function pick(overall: number, mine: boolean, over: Partial<DraftPickView> = {}): DraftPickView {
  return {
    overall,
    round: 1,
    pickInRound: overall,
    team: mine ? team : other,
    outcome: 'pending',
    madeBy: null,
    prospect: null,
    isCoach: mine,
    ...over,
  };
}

function makePage(over: Partial<DraftPageData> = {}): DraftPageData {
  return {
    draftId: 'd',
    totalPicks: 224,
    picksMade: 13,
    classSize: 262,
    state: 'on_clock',
    currentPick: pick(14, true),
    currentSalary: 3_620_000,
    coachPicksLeft: 7,
    board: [
      {
        id: 'a',
        name: 'Malik Thornton',
        position: 'CB',
        age: 21,
        college: 'Georgia',
        rangeLow: 70,
        rangeHigh: 78,
        potential: 'A',
        rank: 3,
      },
      {
        id: 'b',
        name: 'Jalen Pryce',
        position: 'WR',
        age: 21,
        college: 'Ohio State',
        rangeLow: 68,
        rangeHigh: 76,
        potential: 'B+',
        rank: 9,
      },
    ],
    feed: [pick(13, false, { outcome: 'drafted' })],
    coachPicks: [pick(14, true), pick(46, true)],
    needs: [{ position: 'SS', missingStarters: 1, missingBackups: 0, oldStarters: 0 }],
    rosterNeeds: [{ position: 'SS', kind: 'starter' }],
    rosterWarning: null,
    rookiePayroll: 0,
    ...over,
  };
}

beforeEach(() => {
  resetNavigation();
  vi.clearAllMocks();
});

describe('the draft screen on the clock', () => {
  it('shows the slot, the salary and the board with ranges and potential, never a real rating', () => {
    render(<DraftScreen page={makePage()} year={2027} />);

    expect(screen.getByRole('heading', { name: '2027 Draft' })).toBeInTheDocument();
    const clock = screen.getByRole('region', { name: 'You are on the clock' });
    expect(within(clock).getByText('1.14')).toBeInTheDocument();
    expect(screen.getByText(/slot salary \$3\.62M a year for 4 years/)).toBeInTheDocument();
    expect(screen.getByText('70–78')).toBeInTheDocument();
    expect(screen.getByText('B+')).toBeInTheDocument();
    expect(screen.queryByLabelText(/OVR \d+/)).not.toBeInTheDocument();
    expect(screen.getByText('1 starter short')).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith('draft_viewed', { state: 'on_clock' });
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'draft' });
  });

  it('narrows the board by position group', async () => {
    render(<DraftScreen page={makePage()} year={2027} />);
    await userEvent.click(screen.getByRole('button', { name: 'DB' }));

    expect(screen.getByText('Malik Thornton')).toBeInTheDocument();
    expect(screen.queryByText('Jalen Pryce')).not.toBeInTheDocument();
  });

  it('recommends the prospects at the positions the roster lacks, week 1 first', async () => {
    const user = userEvent.setup();
    const kicker = {
      id: 'k',
      name: 'Ryan Fitzgerald',
      position: 'K',
      age: 22,
      college: 'Florida State',
      rangeLow: 66,
      rangeHigh: 72,
      potential: 'B' as const,
      rank: 40,
    };
    const page = makePage({
      board: [...makePage().board, kicker],
      rosterNeeds: [
        { position: 'K', kind: 'week1' },
        { position: 'CB', kind: 'backup' },
      ],
    });
    render(<DraftScreen page={page} year={2027} />);

    expect(screen.getByText('Fills K')).toBeInTheDocument();
    expect(screen.getByText('Backup CB')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Recommended' }));
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'draft.recommended' });

    const rows = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(rows.map((row) => within(row).getAllByRole('cell')[1]!.textContent)).toEqual([
      expect.stringContaining('Ryan Fitzgerald'),
      expect.stringContaining('Malik Thornton'),
    ]);
  });

  it('marks in the team needs what week 1 requires', () => {
    render(
      <DraftScreen
        page={makePage({
          needs: [{ position: 'K', missingStarters: 1, missingBackups: 0, oldStarters: 0 }],
          rosterNeeds: [{ position: 'K', kind: 'week1' }],
        })}
        year={2027}
      />
    );

    expect(screen.getByText('None · week 1')).toBeInTheDocument();
  });

  it('drafts the chosen prospect for the pick on the clock', async () => {
    makeDraftPick.mockResolvedValue({ ok: true, data: { completed: false } });
    render(<DraftScreen page={makePage()} year={2027} />);
    const row = screen.getByText('Jalen Pryce').closest('tr')!;
    await userEvent.click(within(row).getByRole('button', { name: 'Draft' }));

    await waitFor(() =>
      expect(makeDraftPick).toHaveBeenCalledWith({ overall: 14, prospectId: 'b' })
    );
  });

  it('auto-picks and passes the pick', async () => {
    autoPick.mockResolvedValue({ ok: true, data: { completed: false } });
    passPick.mockResolvedValue({ ok: true, data: { completed: false } });
    render(<DraftScreen page={makePage()} year={2027} />);
    await userEvent.click(screen.getByRole('button', { name: 'Auto-pick' }));
    await waitFor(() => expect(autoPick).toHaveBeenCalledWith({ overall: 14 }));
    await userEvent.click(screen.getByRole('button', { name: 'Pass the pick' }));
    await waitFor(() => expect(passPick).toHaveBeenCalledWith({ overall: 14 }));
  });

  it('shows the cap refusal with the space the coach needs', async () => {
    makeDraftPick.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      code: 'no_cap_space',
      message: 'Not enough cap space: you need $1.20M more',
    });
    render(<DraftScreen page={makePage()} year={2027} />);
    const row = screen.getByText('Malik Thornton').closest('tr')!;
    await userEvent.click(within(row).getByRole('button', { name: 'Draft' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('you need $1.20M more');
  });
});

describe('the draft screen while others pick', () => {
  const waiting = () =>
    makePage({ state: 'waiting', currentPick: pick(21, false), coachPicks: [pick(46, true)] });

  it('says who is on the clock and how far the next coach pick is, with no Draft buttons', () => {
    render(<DraftScreen page={waiting()} year={2027} />);

    expect(screen.getByText('1.21')).toBeInTheDocument();
    expect(screen.getByText(/on the clock/)).toBeInTheDocument();
    expect(screen.getByText('Your next pick is 1.46 (#46), 25 picks away')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Draft' })).not.toBeInTheDocument();
  });

  it('moves the draft one pick, to the coach pick and to the end', async () => {
    simDraft.mockResolvedValue({ ok: true, data: { picks: 1, state: 'waiting' } });
    render(<DraftScreen page={waiting()} year={2027} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next pick' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sim to my pick' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sim to the end' }));

    await waitFor(() => expect(simDraft).toHaveBeenCalledTimes(3));
    expect(simDraft.mock.calls.map(([input]) => input.mode)).toEqual([
      'next',
      'to_my_pick',
      'to_end',
    ]);
  });
});

describe('the draft screen when complete', () => {
  const rookie = {
    id: 'r',
    name: 'Tre Whitfield',
    position: 'SS',
    age: 21,
    college: 'LSU',
    rangeLow: 64,
    rangeHigh: 72,
    potential: 'A' as const,
    rank: 15,
    overall: 72,
    salary: 3_620_000,
    years: 4,
  };

  it('shows the coach class with real ratings and contracts, and the links', () => {
    render(
      <DraftScreen
        page={makePage({
          state: 'complete',
          currentPick: null,
          picksMade: 224,
          coachPicks: [pick(14, true, { outcome: 'drafted', prospect: rookie })],
          rookiePayroll: 3_620_000,
          rosterWarning: { active: 59, practiceSquad: 0 },
        })}
        year={2027}
      />
    );

    expect(screen.getByText('Draft complete')).toBeInTheDocument();
    expect(screen.getByText('Your rookie class')).toBeInTheDocument();
    expect(screen.getByLabelText('OVR 72')).toBeInTheDocument();
    expect(screen.getByText('$3.62M · 4 yrs')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'See the roster' })).toHaveAttribute(
      'href',
      '/play/roster'
    );
    expect(screen.getByRole('link', { name: 'Undrafted free agents' })).toHaveAttribute(
      'href',
      '/play/market'
    );
    expect(screen.getAllByText(/cut down before week 1/).length).toBeGreaterThan(0);
  });

  it('puts the coach best pick, with his slot and name, in the rookie class', () => {
    render(
      <DraftScreen
        page={makePage({
          state: 'complete',
          currentPick: null,
          picksMade: 224,
          coachPicks: [pick(14, true, { outcome: 'drafted', prospect: rookie })],
          rookiePayroll: 3_620_000,
        })}
        year={2027}
      />
    );

    const rookies = screen.getByText('Your rookie class').closest<HTMLElement>('.overflow-hidden')!;
    expect(within(rookies).getByText('1.14')).toBeInTheDocument();
    expect(within(rookies).getByText('Tre Whitfield')).toBeInTheDocument();
    expect(screen.getAllByText(/\$3\.62M/).length).toBeGreaterThan(0);
  });
});
