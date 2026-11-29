import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JobOfferScreen } from './jobOfferScreen';

import { makeEmployedOffer } from '@game/__tests__/mocks/employedOffer';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { gamePaths } from '@game/navigation/gamePaths';

const answerEmployedOffer = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/employedOffer/answerEmployedOffer', () => ({
  answerEmployedOffer: (...args: unknown[]) => answerEmployedOffer(...args),
}));

beforeEach(() => {
  resetNavigation();
  answerEmployedOffer.mockReset();
});

describe('the job offer screen, waiting', () => {
  it('names both teams and promises a safe current job', () => {
    render(<JobOfferScreen offer={makeEmployedOffer()} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'The Panthers want you as their coach' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Your Packers job is safe: you coach them until this season ends/)
    ).toBeInTheDocument();
    expect(screen.getByText(/Declining changes nothing/)).toBeInTheDocument();
  });

  it('goes to the Central after declining', async () => {
    answerEmployedOffer.mockResolvedValue({ ok: true, data: { status: 'declined' } });
    render(<JobOfferScreen offer={makeEmployedOffer({ id: 'offer-3' })} />);

    fireEvent.click(screen.getByRole('button', { name: 'Decline' }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(gamePaths.dashboard));
    expect(answerEmployedOffer).toHaveBeenCalledWith({ offerId: 'offer-3', answer: 'decline' });
  });

  it('stays on the screen after taking the job', async () => {
    answerEmployedOffer.mockResolvedValue({ ok: true, data: { status: 'taken' } });
    render(<JobOfferScreen offer={makeEmployedOffer()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Take the job' }));

    await waitFor(() => expect(answerEmployedOffer).toHaveBeenCalled());
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('shows the refusal message', async () => {
    answerEmployedOffer.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'There is no open offer like that.',
    });
    render(<JobOfferScreen offer={makeEmployedOffer()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Take the job' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('There is no open offer like that.');
  });
});

describe('the job offer screen, taken', () => {
  it('shows the saved answer, the move and a way back to the Central', () => {
    render(<JobOfferScreen offer={makeEmployedOffer({ status: 'taken' })} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'You will coach the Panthers' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Your answer is saved. The Packers finish this season with you.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('You move to the Carolina Panthers when this season ends')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the Central' })).toHaveAttribute(
      'href',
      gamePaths.dashboard
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
