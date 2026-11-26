import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RenewalsScreen } from './renewalsScreen';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { makeRenewalRow, makeRenewalsPage } from '@game/__tests__/mocks/renewalsPage';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const offerRenewal = vi.fn();
vi.mock('@game/server/actions/renewals/offerRenewal', () => ({
  offerRenewal: (input: unknown) => offerRenewal(input),
}));

beforeEach(() => {
  resetNavigation();
  trackEvent.mockClear();
  offerRenewal.mockReset();
});

describe('the renewals page', () => {
  it('shows the next season cap, the ending contracts and the first player to renew', () => {
    render(<RenewalsScreen page={makeRenewalsPage()} />);

    const strip = screen.getByRole('region', { name: "Next season's cap" });
    expect(within(strip).getByText('$268.12M')).toBeInTheDocument();
    expect(within(strip).getByText('$32.98M')).toBeInTheDocument();
    expect(within(strip).getByText('0 of 2')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Contracts ending' })).toHaveTextContent(
      'Tyrell Ames'
    );
    expect(screen.getByRole('heading', { name: 'Marcus Bell' })).toBeInTheDocument();
    expect(trackEvent).toHaveBeenCalledWith('renewals_viewed', { state: 'open' });
  });

  it('shows how many were renewed, how many will leave and each ask with its years', () => {
    render(
      <RenewalsScreen
        page={makeRenewalsPage({
          renewedCount: 1,
          leavingCount: 1,
          rows: [
            makeRenewalRow({ status: 'renewed', renewedSalary: 3_400_000, renewedYears: 3 }),
            makeRenewalRow({
              playerId: 'p2',
              name: 'Tyrell Ames',
              askSalary: 5_000_000,
              askYears: 2,
            }),
          ],
        })}
      />
    );

    const strip = screen.getByRole('region', { name: "Next season's cap" });
    expect(within(strip).getByText('1 of 2')).toBeInTheDocument();
    expect(within(strip).getByText('1 will leave if you do nothing')).toBeInTheDocument();
    const list = screen.getByRole('region', { name: 'Contracts ending' });
    expect(within(list).getByText(/asks \$5\.00M · 2 yrs/)).toBeInTheDocument();
  });

  it('sends the offer and shows the refusal with the interest and the reasons', async () => {
    offerRenewal.mockResolvedValue({
      ok: true,
      data: {
        accepted: false,
        reason: 'interest_low',
        interest: 'cold',
        factors: [
          { tag: 'money', tone: 'bad' },
          { tag: 'role', tone: 'good' },
          { tag: 'record', tone: 'mid' },
        ],
      },
    });
    render(<RenewalsScreen page={makeRenewalsPage()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Offer renewal' }));

    expect(offerRenewal).toHaveBeenCalledWith({ playerId: 'p1', salary: 3_400_000, years: 3 });
    expect(await screen.findByText('Refused: interest too low')).toBeInTheDocument();
    expect(screen.getByText(/His interest · cold/)).toBeInTheDocument();
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
  });

  it('blocks an offer over the next season cap before sending it', async () => {
    render(<RenewalsScreen page={makeRenewalsPage({ space: 1_000_000 })} />);

    expect(screen.getByText('No cap space')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Offer renewal' })).toBeDisabled();
    await userEvent.clear(screen.getByLabelText('Salary per year ($M)'));
    await userEvent.type(screen.getByLabelText('Salary per year ($M)'), '0.9');
    expect(screen.queryByText('No cap space')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Offer renewal' })).toBeEnabled();
  });

  it('locks a renewed player and switches the offer panel to another one', async () => {
    const page = makeRenewalsPage({
      rows: [
        makeRenewalRow({ status: 'renewed', renewedSalary: 3_500_000, renewedYears: 3 }),
        makeRenewalRow({ playerId: 'p2', name: 'Tyrell Ames' }),
      ],
      renewedCount: 1,
      leavingCount: 1,
    });
    render(<RenewalsScreen page={page} />);

    expect(screen.getByRole('heading', { name: 'Tyrell Ames' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Marcus Bell/ }));
    expect(screen.getByRole('button', { name: 'Renewed' })).toBeDisabled();
  });

  it('shows the closed window and does not let the coach offer', () => {
    render(<RenewalsScreen page={makeRenewalsPage({ window: 'closed' })} />);

    expect(screen.getByText('Renewals are closed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Offer renewal' })).toBeDisabled();
    expect(trackEvent).toHaveBeenCalledWith('renewals_viewed', { state: 'closed' });
  });
});
