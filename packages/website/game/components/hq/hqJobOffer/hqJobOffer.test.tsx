import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HqJobOffer } from './hqJobOffer';

import { makeEmployedOffer } from '@game/__tests__/mocks/employedOffer';
import { renderInDemoLeague } from '@game/__tests__/utils/renderInDemoLeague';
import { gamePaths } from '@game/navigation/gamePaths';

const answerEmployedOffer = vi.fn();
const trackEvent = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/employedOffer/answerEmployedOffer', () => ({
  answerEmployedOffer: (...args: unknown[]) => answerEmployedOffer(...args),
}));
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  answerEmployedOffer.mockReset();
  trackEvent.mockReset();
});

describe('the Central job offer block, waiting', () => {
  it('shows the pill, the sentence and a link to the offer screen', () => {
    renderInDemoLeague(<HqJobOffer offer={makeEmployedOffer()} />);

    expect(screen.getByText('Waiting')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Offer details/ })).toHaveAttribute(
      'href',
      gamePaths.jobOffer
    );
    expect(
      screen.getByText(/You keep coaching the Packers until the season ends/)
    ).toBeInTheDocument();
  });

  it.each([
    ['Take the job', 'accept'],
    ['Decline', 'decline'],
  ] as const)('sends %s as %s', async (name, answer) => {
    answerEmployedOffer.mockResolvedValue({ ok: true, data: { status: 'taken' } });
    renderInDemoLeague(<HqJobOffer offer={makeEmployedOffer({ id: 'offer-9' })} />);

    fireEvent.click(screen.getByRole('button', { name }));

    await waitFor(() =>
      expect(answerEmployedOffer).toHaveBeenCalledWith({ offerId: 'offer-9', answer })
    );
  });

  it('disables both buttons while the answer is pending', async () => {
    let finish: (value: unknown) => void = () => {};
    answerEmployedOffer.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderInDemoLeague(<HqJobOffer offer={makeEmployedOffer()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Take the job' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Decline' })).toBeDisabled());
    expect(screen.getByRole('button', { name: 'Take the job' })).toBeDisabled();
    finish({ ok: true, data: { status: 'taken' } });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Decline' })).toBeEnabled());
  });

  it('shows a refused answer in an alert', async () => {
    answerEmployedOffer.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'There is no open offer like that.',
    });
    renderInDemoLeague(<HqJobOffer offer={makeEmployedOffer()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('There is no open offer like that.');
  });

  it('counts a click on Offer details as a use of the feature', () => {
    renderInDemoLeague(<HqJobOffer offer={makeEmployedOffer()} />);

    fireEvent.click(screen.getByRole('link', { name: /Offer details/ }));

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'central.job_offer' });
  });
});

describe('the Central job offer block, taken', () => {
  it('shows the green line and no buttons', () => {
    renderInDemoLeague(<HqJobOffer offer={makeEmployedOffer({ status: 'taken' })} />);

    expect(screen.getByText('Accepted')).toBeInTheDocument();
    expect(
      screen.getByText('You move to the Carolina Panthers when this season ends')
    ).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
