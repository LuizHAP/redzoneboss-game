import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MarketScreen } from './marketScreen';

import { makeFreeAgent, makeMarketPage } from '@game/__tests__/mocks/marketPage';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const makeOffer = vi.fn();
vi.mock('@game/server/actions/makeOffer', () => ({
  makeOffer: (input: unknown) => makeOffer(input),
}));

beforeEach(() => {
  resetNavigation();
  trackEvent.mockClear();
  makeOffer.mockReset();
});

describe('the Cap tab', () => {
  it('shows the cap, the payroll, the space and how far the payroll is above the floor', () => {
    render(<MarketScreen poolCount={null} page={makeMarketPage()} tab="cap" />);

    const summary = screen.getByRole('region', { name: 'Salary cap summary' });
    expect(within(summary).getByText('$301.10M')).toBeInTheDocument();
    expect(within(summary).getByText('$276.80M')).toBeInTheDocument();
    expect(within(summary).getByText('$24.30M')).toBeInTheDocument();
    expect(within(summary).getByText('$253.05M')).toBeInTheDocument();
    expect(within(summary).getByText('$23.75M below your payroll')).toBeInTheDocument();
    expect(screen.getByText('91.9% of the cap used · above the floor')).toBeInTheDocument();
  });

  it('says how much is missing to reach the floor when the payroll is under it', () => {
    const page = makeMarketPage();
    render(
      <MarketScreen
        poolCount={null}
        page={{
          ...page,
          cap: { ...page.cap, payroll: 250_000_000, space: 51_100_000, belowFloorBy: 3_050_000 },
        }}
        tab="cap"
      />
    );

    expect(screen.getByText('$3.05M short of the floor')).toBeInTheDocument();
    expect(screen.getByText(/below the floor$/)).toBeInTheDocument();
  });

  it('shows a payroll over the cap as a negative space in red', () => {
    const page = makeMarketPage();
    render(
      <MarketScreen
        poolCount={null}
        page={{ ...page, cap: { ...page.cap, payroll: 303_000_000, space: -1_900_000 } }}
        tab="cap"
      />
    );

    expect(screen.getByText('-$1.90M').className).toContain('text-red-500');
    expect(screen.getByText('Over the cap')).toBeInTheDocument();
  });

  it('lists the expiring contracts with their total, and the top salaries with their years', () => {
    render(<MarketScreen poolCount={null} page={makeMarketPage()} tab="cap" />);

    const expiring = screen.getByRole('region', { name: 'Contracts expiring' });
    expect(within(expiring).getByText('Tyrod Taylor')).toBeInTheDocument();
    expect(within(expiring).getByText('Pierre Strong')).toBeInTheDocument();
    expect(within(expiring).getByText('2 contracts')).toBeInTheDocument();
    expect(
      within(expiring).getByText('$3.10M comes off the payroll if they leave')
    ).toBeInTheDocument();
    const top = screen.getByRole('region', { name: 'Top salaries' });
    expect(within(top).getByText('Jordan Love')).toBeInTheDocument();
    expect(within(top).getByText('2 yrs')).toBeInTheDocument();
    expect(within(top).getByRole('link', { name: 'Roster' })).toHaveAttribute(
      'href',
      '/play/roster'
    );
  });

  it('says so when no contract ends this season', () => {
    const page = makeMarketPage();
    render(
      <MarketScreen
        poolCount={null}
        page={{ ...page, cap: { ...page.cap, expiring: [] } }}
        tab="cap"
      />
    );

    expect(screen.getByText('No contract ends this season.')).toBeInTheDocument();
    expect(screen.getByText('0 contracts')).toBeInTheDocument();
  });
});

describe('the page frame', () => {
  it('links the two tabs and marks the open one', () => {
    render(<MarketScreen poolCount={null} page={makeMarketPage()} tab="free_agents" />);

    const tabs = screen.getByRole('navigation', { name: 'Market' });
    expect(within(tabs).getByRole('link', { name: 'Cap' })).toHaveAttribute('href', '/play/market');
    expect(within(tabs).getByRole('link', { name: 'Free agents' })).toHaveAttribute(
      'href',
      '/play/market?tab=free_agents'
    );
    expect(within(tabs).getByRole('link', { name: 'Free agents' })).toHaveAttribute(
      'aria-current',
      'page'
    );
    expect(within(tabs).getByRole('link', { name: 'Cap' })).not.toHaveAttribute('aria-current');
  });

  it('keeps the filters in the link of the Free agents tab', () => {
    const page = makeMarketPage({
      filters: { position: 'WR', minOverall: 75, maxAge: 30, view: 'all' },
    });
    render(<MarketScreen poolCount={null} page={page} tab="cap" />);

    expect(screen.getByRole('link', { name: 'Free agents' })).toHaveAttribute(
      'href',
      '/play/market?tab=free_agents&position=WR&minOverall=75&maxAge=30'
    );
  });

  it('says whether free agency is open or closed', () => {
    const { unmount } = render(<MarketScreen poolCount={null} page={makeMarketPage()} tab="cap" />);
    expect(screen.getByText('Free agency open')).toBeInTheDocument();
    unmount();

    render(<MarketScreen poolCount={null} page={makeMarketPage({ window: 'closed' })} tab="cap" />);
    expect(screen.getByText('Window closed')).toBeInTheDocument();
    expect(screen.getByText('Reopens when the season ends')).toBeInTheDocument();
  });

  it('counts the view of the tab and the feature once, and a switch of tab again', () => {
    const { rerender } = render(
      <MarketScreen poolCount={null} page={makeMarketPage()} tab="cap" />
    );
    rerender(<MarketScreen poolCount={null} page={makeMarketPage()} tab="cap" />);

    expect(trackEvent.mock.calls).toEqual([
      ['feature_used', { feature: 'market' }],
      ['market_viewed', { tab: 'cap' }],
    ]);

    rerender(<MarketScreen poolCount={null} page={makeMarketPage()} tab="free_agents" />);

    expect(trackEvent).toHaveBeenLastCalledWith('market_viewed', { tab: 'free_agents' });
    expect(trackEvent).toHaveBeenCalledTimes(3);
  });
});

describe('the Free agents tab', () => {
  it('lists each free agent with the ask and the years', () => {
    render(<MarketScreen poolCount={null} page={makeMarketPage()} tab="free_agents" />);

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(2);
    expect(within(rows[0]!).getByText('Darius Webb')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('$9.40M')).toBeInTheDocument();
    expect(within(rows[0]!).getByText('3 yrs')).toBeInTheDocument();
    expect(within(rows[1]!).getByText('Marcus Hollins')).toBeInTheDocument();
  });

  it('sends the position, rating and age filters to the address', async () => {
    const user = userEvent.setup();
    const page = makeMarketPage({
      filters: { position: null, minOverall: 0, maxAge: null, view: 'all' },
    });
    render(<MarketScreen poolCount={null} page={page} tab="free_agents" />);

    await user.selectOptions(screen.getByLabelText('Position'), 'CB');
    expect(router.push).toHaveBeenLastCalledWith('/play/market?tab=free_agents&position=CB', {
      scroll: false,
    });
    await user.selectOptions(screen.getByLabelText('Minimum OVR'), '75');
    expect(router.push).toHaveBeenLastCalledWith('/play/market?tab=free_agents&minOverall=75', {
      scroll: false,
    });
    await user.selectOptions(screen.getByLabelText('Maximum age'), '30');
    expect(router.push).toHaveBeenLastCalledWith('/play/market?tab=free_agents&maxAge=30', {
      scroll: false,
    });
  });

  it('shows the filters of the address as chosen, and keeps the others when one changes', async () => {
    const user = userEvent.setup();
    const page = makeMarketPage({
      filters: { position: 'WR', minOverall: 75, maxAge: null, view: 'all' },
    });
    render(<MarketScreen poolCount={null} page={page} tab="free_agents" />);

    expect(screen.getByLabelText('Position')).toHaveValue('WR');
    expect(screen.getByLabelText('Minimum OVR')).toHaveValue('75');
    await user.selectOptions(screen.getByLabelText('Maximum age'), '28');
    expect(router.push).toHaveBeenLastCalledWith(
      '/play/market?tab=free_agents&position=WR&minOverall=75&maxAge=28',
      { scroll: false }
    );
  });

  it('marks the need each recommended free agent fills and says what Recommended lists', () => {
    const page = makeMarketPage({
      filters: { position: null, minOverall: 0, maxAge: null, view: 'recommended' },
      needs: [
        { position: 'K', kind: 'week1' },
        { position: 'LT', kind: 'starter' },
      ],
      freeAgents: [
        makeFreeAgent({ playerId: 'k', name: 'Evan McPherson', position: 'K' }),
        makeFreeAgent({ playerId: 'lt', name: 'Orlando Brown', position: 'LT' }),
      ],
    });
    render(<MarketScreen poolCount={null} page={page} tab="free_agents" />);

    expect(screen.getByText('Fills K')).toBeInTheDocument();
    expect(screen.getByText('Starter LT')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recommended' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByText(/^Recommended lists the free agents/)).toBeInTheDocument();
  });

  it('switches between the recommended free agents and all of them through the address', async () => {
    const user = userEvent.setup();
    render(<MarketScreen poolCount={null} page={makeMarketPage()} tab="free_agents" />);

    await user.click(screen.getByRole('button', { name: 'Recommended' }));
    expect(router.push).toHaveBeenLastCalledWith('/play/market?tab=free_agents&view=recommended', {
      scroll: false,
    });
    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'market.recommended' });
    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(router.push).toHaveBeenLastCalledWith('/play/market?tab=free_agents', {
      scroll: false,
    });
  });

  it('says what week 1 lacks and links to the recommended free agents', () => {
    const page = makeMarketPage({
      weekOne: { active: 30, minimum: 46, missing: ['K', 'P'] },
      needs: [
        { position: 'K', kind: 'week1' },
        { position: 'P', kind: 'week1' },
      ],
    });
    render(<MarketScreen poolCount={null} page={page} tab="cap" />);

    const box = screen.getByTestId('week-one-roster');
    expect(
      within(box).getByText(
        'Week 1 needs 46 active players (you have 30) and a K and a P. Kickoff and Advance week wait until the roster has them.'
      )
    ).toBeInTheDocument();
    expect(within(box).getByText('K · week 1')).toBeInTheDocument();
    expect(within(box).getByRole('link', { name: /Show recommended free agents/ })).toHaveAttribute(
      'href',
      '/play/market?tab=free_agents&view=recommended'
    );
  });

  it('shows no week 1 box when the roster is ready', () => {
    render(<MarketScreen poolCount={null} page={makeMarketPage({ weekOne: null })} tab="cap" />);

    expect(screen.queryByTestId('week-one-roster')).not.toBeInTheDocument();
  });

  it('explains an empty pool, and an empty answer to the filters', () => {
    const { unmount } = render(
      <MarketScreen poolCount={null} page={makeMarketPage({ freeAgents: [] })} tab="free_agents" />
    );
    expect(screen.getByText(/No free agents yet/)).toBeInTheDocument();
    unmount();

    render(
      <MarketScreen
        poolCount={null}
        page={makeMarketPage({
          freeAgents: [],
          filters: { position: 'K', minOverall: 0, maxAge: null, view: 'all' },
        })}
        tab="free_agents"
      />
    );
    expect(screen.getByText(/No free agent matches these filters/)).toBeInTheDocument();
  });

  it('shows how many players are in the pool next to the cap space', () => {
    render(<MarketScreen poolCount={37} page={makeMarketPage()} tab="free_agents" />);

    expect(screen.getByText('37 in the pool')).toBeInTheDocument();
    expect(screen.getByText('Your cap space:')).toBeInTheDocument();
  });

  it('shows no pool size when the hub has none', () => {
    render(<MarketScreen poolCount={null} page={makeMarketPage()} tab="free_agents" />);

    expect(screen.queryByText(/^\d+ in the pool$/)).not.toBeInTheDocument();
  });

  it('keeps the cap space, the payroll and the floor on the Cap tab', () => {
    render(<MarketScreen poolCount={37} page={makeMarketPage()} tab="cap" />);

    expect(screen.queryByText(/^\d+ in the pool$/)).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Salary cap summary' })).toBeInTheDocument();
  });

  it('disables every offer button while the window is closed', () => {
    render(
      <MarketScreen
        poolCount={null}
        page={makeMarketPage({ window: 'closed' })}
        tab="free_agents"
      />
    );

    for (const button of screen.getAllByRole('button', { name: /Make offer/ })) {
      expect(button).toBeDisabled();
    }
  });
});

describe('the offer panel', () => {
  async function openOffer(user: ReturnType<typeof userEvent.setup>, page = makeMarketPage()) {
    render(<MarketScreen poolCount={null} page={page} tab="free_agents" />);
    await user.click(screen.getByRole('button', { name: 'Make offer to Darius Webb' }));
    return screen.getByTestId('offer-panel');
  }

  it('opens on the ask and shows the cap space and payroll before and after the offer', async () => {
    const panel = await openOffer(userEvent.setup());

    expect(within(panel).getByText('Darius Webb')).toBeInTheDocument();
    expect(within(panel).getByText('WR · age 28 · asking $9.40M for 3 yrs')).toBeInTheDocument();
    expect(within(panel).getByLabelText('Salary per year ($M)')).toHaveValue('9.40');
    expect(within(panel).getByLabelText('Years')).toHaveValue('3');
    const space = within(panel).getByRole('row', { name: /Cap space/ });
    expect(space).toHaveTextContent('$24.30M$14.90M');
    expect(within(panel).getByRole('row', { name: /Payroll/ })).toHaveTextContent(
      '$276.80M$286.20M'
    );
  });

  it('updates the impact as the salary changes', async () => {
    const user = userEvent.setup();
    const panel = await openOffer(user);

    await user.clear(within(panel).getByLabelText('Salary per year ($M)'));
    await user.type(within(panel).getByLabelText('Salary per year ($M)'), '5');

    expect(within(panel).getByRole('row', { name: /Cap space/ })).toHaveTextContent(
      '$24.30M$19.30M'
    );
  });

  it('blocks an offer that passes the cap before sending it, saying by how much', async () => {
    const user = userEvent.setup();
    const page = makeMarketPage();
    const panel = await openOffer(user, {
      ...page,
      cap: { ...page.cap, space: 6_200_000, payroll: 294_900_000 },
    });

    expect(within(panel).getByText('No cap space')).toBeInTheDocument();
    expect(
      within(panel).getByText(/This offer puts the payroll \$3\.20M over the \$301\.10M cap/)
    ).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Send offer' })).toBeDisabled();
    expect(makeOffer).not.toHaveBeenCalled();
  });

  it('sends the salary in dollars, the years and the player, and shows the signing', async () => {
    const user = userEvent.setup();
    makeOffer.mockResolvedValue({
      ok: true,
      data: { accepted: true, salary: 9_400_000, years: 3, squad: 'active' },
    });
    const panel = await openOffer(user);

    await user.click(within(panel).getByRole('button', { name: 'Send offer' }));

    await waitFor(() => expect(within(panel).getByText('Signed')).toBeInTheDocument());
    expect(makeOffer).toHaveBeenCalledWith({ playerId: 'fa1', salary: 9_400_000, years: 3 });
    expect(
      within(panel).getByText(/joins your team on \$9\.40M a year for 3 years/)
    ).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: 'Open Roster' })).toHaveAttribute(
      'href',
      '/play/roster'
    );
  });

  it('shows a refusal for low interest and lets the coach change the offer', async () => {
    const user = userEvent.setup();
    makeOffer.mockResolvedValue({ ok: true, data: { accepted: false, reason: 'interest_low' } });
    const panel = await openOffer(user);

    await user.click(within(panel).getByRole('button', { name: 'Send offer' }));

    await waitFor(() =>
      expect(within(panel).getByText('Refused: interest too low')).toBeInTheDocument()
    );
    expect(within(panel).getByLabelText('Salary per year ($M)')).toBeDisabled();
    await user.click(within(panel).getByRole('button', { name: 'Change offer' }));
    expect(within(panel).queryByText('Refused: interest too low')).not.toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Send offer' })).toBeEnabled();
  });

  it.each([
    ['roster_full', 'Roster full'],
    ['salary_too_low', 'Salary too low'],
    ['years_invalid', 'Contract length'],
    ['window_closed', 'Window closed'],
    ['not_free', 'No longer free'],
  ])('shows the %s refusal', async (reason, title) => {
    const user = userEvent.setup();
    makeOffer.mockResolvedValue({ ok: true, data: { accepted: false, reason } });
    const panel = await openOffer(user);

    await user.click(within(panel).getByRole('button', { name: 'Send offer' }));

    await waitFor(() => expect(within(panel).getByText(title)).toBeInTheDocument());
  });

  it('shows the cap shortfall the league reports', async () => {
    const user = userEvent.setup();
    makeOffer.mockResolvedValue({
      ok: true,
      data: { accepted: false, reason: 'no_cap_space', missing: 1_900_000 },
    });
    const panel = await openOffer(user);

    await user.click(within(panel).getByRole('button', { name: 'Send offer' }));

    await waitFor(() =>
      expect(
        within(panel).getByText(/payroll \$1\.90M over the \$301\.10M cap/)
      ).toBeInTheDocument()
    );
  });

  it('shows the message of a failed action and keeps the offer open to retry', async () => {
    const user = userEvent.setup();
    makeOffer.mockResolvedValue({ ok: false, error: 'career_busy', message: 'Try again soon' });
    const panel = await openOffer(user);

    await user.click(within(panel).getByRole('button', { name: 'Send offer' }));

    await waitFor(() => expect(within(panel).getByText('Try again soon')).toBeInTheDocument());
    expect(within(panel).getByText('Offer not sent')).toBeInTheDocument();
  });

  it('does not send an empty or zero salary', async () => {
    const user = userEvent.setup();
    const panel = await openOffer(user);

    await user.clear(within(panel).getByLabelText('Salary per year ($M)'));

    expect(within(panel).getByRole('button', { name: 'Send offer' })).toBeDisabled();
    await user.type(within(panel).getByLabelText('Salary per year ($M)'), '0');
    expect(within(panel).getByRole('button', { name: 'Send offer' })).toBeDisabled();
  });

  it('closes with Cancel and opens on another player with his own ask', async () => {
    const user = userEvent.setup();
    const panel = await openOffer(user);

    await user.click(within(panel).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByTestId('offer-panel')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Make offer to Marcus Hollins' }));

    expect(screen.getByLabelText('Salary per year ($M)')).toHaveValue('8.10');
    expect(screen.getByLabelText('Years')).toHaveValue('4');
  });

  it('shows the free agent sent in the list as given', async () => {
    const page = makeMarketPage({ freeAgents: [makeFreeAgent({ askYears: 1 })] });
    const panel = await openOffer(userEvent.setup(), page);

    expect(within(panel).getByText(/asking \$9\.40M for 1 yr$/)).toBeInTheDocument();
  });
});
