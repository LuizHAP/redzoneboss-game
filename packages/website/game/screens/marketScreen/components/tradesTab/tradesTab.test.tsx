import type { TradePlayerRow, TradesPage, TradeTeamSide } from '@endzone/shared/types/trade';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TradesTab } from './tradesTab';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

const proposeTrade = vi.fn();
vi.mock('@game/server/actions/trades/proposeTrade', () => ({
  proposeTrade: (input: unknown) => proposeTrade(input),
}));
const answerTradeProposal = vi.fn();
vi.mock('@game/server/actions/trades/answerTradeProposal', () => ({
  answerTradeProposal: (input: unknown) => answerTradeProposal(input),
}));

function row(playerId: string, name: string, overrides: Partial<TradePlayerRow> = {}) {
  return {
    playerId,
    name,
    position: 'LB',
    overall: 60,
    age: 27,
    salary: 1_000_000,
    contractYears: 2,
    status: 'active',
    renewalSalary: null,
    ...overrides,
  };
}

function side(
  teamId: string,
  name: string,
  shortName: string,
  stars: TradePlayerRow[]
): TradeTeamSide {
  const filler = ['QB', 'K', 'P', 'LB', 'LB', 'LB'].map((position, i) =>
    row(`${teamId}-${i}`, `${shortName} ${i}`, { position })
  );
  const players = [...stars, ...filler];
  return {
    teamId,
    name,
    shortName,
    abbreviation: teamId,
    record: '4-2',
    payrollMode: 'current',
    payroll: players.reduce((sum, p) => sum + p.salary, 0),
    activeCount: players.length,
    practiceSquadCount: 0,
    players,
  };
}

const irving = row('irving', 'Bucky Irving', { position: 'RB', overall: 82, salary: 1_260_000 });
const young = row('young', 'Chase Young', { position: 'DE', overall: 88, salary: 9_610_000 });
const jackson = row('jackson', 'Donte Jackson', { position: 'CB', overall: 77, age: 32 });

function makePage(overrides: Partial<TradesPage> = {}): TradesPage {
  const coach = side('team-tb', 'Tampa Bay Buccaneers', 'Buccaneers', [irving]);
  const partner = side('team-no', 'New Orleans Saints', 'Saints', [young, jackson]);
  return {
    window: { state: 'open', deadlineWeek: 9, closesThisWeek: false, weeksLeft: 4 },
    cap: 301_100_000,
    coach,
    partner,
    partners: [
      {
        teamId: 'team-atl',
        name: 'Atlanta Falcons',
        shortName: 'Falcons',
        abbreviation: 'ATL',
        record: '3-3',
      },
      {
        teamId: 'team-no',
        name: 'New Orleans Saints',
        shortName: 'Saints',
        abbreviation: 'NO',
        record: '4-2',
      },
    ],
    proposals: [
      {
        proposalId: 'p1',
        team: {
          teamId: 'team-no',
          name: 'New Orleans Saints',
          shortName: 'Saints',
          abbreviation: 'NO',
          record: '4-2',
        },
        receive: jackson,
        give: irving,
        capSpaceAfter: 4_400_000,
        expiresAfterWeek: 6,
      },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  resetNavigation();
  proposeTrade.mockReset();
  answerTradeProposal.mockReset();
});

async function pick(user: ReturnType<typeof userEvent.setup>, give: string, get: string) {
  await user.click(
    within(screen.getByRole('group', { name: /You give/ })).getByLabelText(new RegExp(give))
  );
  await user.click(
    within(screen.getByRole('group', { name: /You get/ })).getByLabelText(new RegExp(get))
  );
}

describe('the Trades tab', () => {
  it('shows the deadline, the partner select and both rosters, with Send off until both sides have a player', () => {
    render(<TradesTab page={makePage()} />);

    expect(
      screen.getByText('Trades are open until the deadline, the end of week 9: 4 weeks left.')
    ).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Trade with' })).toHaveValue('team-no');
    expect(screen.getByRole('option', { name: 'Atlanta Falcons · 3-3' })).toBeInTheDocument();
    expect(
      screen.getByRole('group', { name: 'You give · Tampa Bay Buccaneers' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send trade' })).toBeDisabled();
    expect(screen.getByText('Pick at least one player on each side.')).toBeInTheDocument();
  });

  it('recomputes both caps and rosters, sends the trade and shows it done', async () => {
    const user = userEvent.setup();
    proposeTrade.mockResolvedValue({ ok: true, data: { accepted: true } });
    render(<TradesTab page={makePage()} />);

    await pick(user, 'Bucky Irving', 'Chase Young');
    const table = screen.getByText('After the trade').parentElement!.parentElement!;
    expect(within(table).getByText('$15.61M')).toBeInTheDocument();
    expect(within(table).getByText('$285.49M')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send trade' }));

    expect(proposeTrade).toHaveBeenCalledWith({
      teamId: 'team-no',
      give: ['irving'],
      receive: ['young'],
    });
    expect(await screen.findByText('Trade done')).toBeInTheDocument();
    expect(
      screen.getByText(/Chase Young joins the Buccaneers; Bucky Irving goes to the Saints/)
    ).toBeInTheDocument();
    expect(router.refresh).toHaveBeenCalled();
  });

  it('says how close a refused trade was', async () => {
    const user = userEvent.setup();
    proposeTrade.mockResolvedValue({
      ok: true,
      data: { accepted: false, reason: 'refused', gap: 'close' },
    });
    render(<TradesTab page={makePage()} />);

    await pick(user, 'Bucky Irving', 'Chase Young');
    await user.click(screen.getByRole('button', { name: 'Send trade' }));

    expect(await screen.findByText('Refused, but close')).toBeInTheDocument();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('blocks a trade over the cap before it is sent', async () => {
    const user = userEvent.setup();
    render(<TradesTab page={makePage({ cap: 13_000_000 })} />);

    await pick(user, 'Bucky Irving', 'Chase Young');

    expect(screen.getByText('Over the cap')).toBeInTheDocument();
    expect(
      screen.getByText(/puts the Buccaneers \$2\.61M over the \$13\.00M cap/)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send trade' })).toBeDisabled();
  });

  it('closes everything after the deadline', () => {
    render(
      <TradesTab
        page={makePage({
          window: { state: 'closed', deadlineWeek: 9, closesThisWeek: false, weeksLeft: 0 },
        })}
      />
    );

    expect(
      screen.getByText(/The trade deadline passed after week 9/, { selector: 'span' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send trade' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Accept trade' })).toBeDisabled();
  });

  it('opens another team from the select', async () => {
    const user = userEvent.setup();
    render(<TradesTab page={makePage()} />);

    await user.selectOptions(screen.getByRole('combobox', { name: 'Trade with' }), 'team-atl');

    expect(router.push).toHaveBeenCalledWith('/play/market?tab=trades&team=team-atl', {
      scroll: false,
    });
  });

  it('lists each offer with what the coach gives and gets and when it expires', () => {
    render(<TradesTab page={makePage()} />);

    const offer = screen.getByRole('article', { name: 'Offer from the New Orleans Saints' });
    expect(within(offer).getByText(/Donte Jackson/)).toBeInTheDocument();
    expect(within(offer).getByText(/Bucky Irving/)).toBeInTheDocument();
    expect(within(offer).getByText('Expires after week 6')).toBeInTheDocument();
  });

  it('accepts and declines an offer from another team', async () => {
    const user = userEvent.setup();
    answerTradeProposal.mockResolvedValue({ ok: true, data: { answer: 'accepted' } });
    render(<TradesTab page={makePage()} />);

    const offer = screen.getByRole('article', { name: 'Offer from the New Orleans Saints' });
    expect(within(offer).getByText('Expires after week 6')).toBeInTheDocument();
    await user.click(within(offer).getByRole('button', { name: 'Accept trade' }));

    expect(answerTradeProposal).toHaveBeenCalledWith({ proposalId: 'p1', answer: 'accept' });
    expect(await screen.findByText(/Donte Jackson joins the Buccaneers/)).toBeInTheDocument();
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());

    answerTradeProposal.mockResolvedValue({ ok: true, data: { answer: 'declined' } });
    await user.click(within(offer).getByRole('button', { name: 'Decline' }));
    expect(answerTradeProposal).toHaveBeenLastCalledWith({ proposalId: 'p1', answer: 'decline' });
  });
});
