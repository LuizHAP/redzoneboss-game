import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FiredScreen } from './firedScreen';

import { makeDismissalView } from '@game/__tests__/mocks/dismissalView';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { gamePaths } from '@game/navigation/gamePaths';

const acceptJobOffer = vi.fn();
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/server/actions/acceptJobOffer', () => ({
  acceptJobOffer: (...args: unknown[]) => acceptJobOffer(...args),
}));

beforeEach(() => {
  resetNavigation();
  acceptJobOffer.mockReset();
});

describe('the dismissal screen', () => {
  it('says who dismissed the coach, why, and how the season stood', () => {
    render(<FiredScreen dismissal={makeDismissalView()} />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'You have been dismissed by the Packers' })
    ).toBeInTheDocument();
    expect(screen.getByText('Black Monday: the goal was missed')).toBeInTheDocument();
    expect(
      screen.getByText(
        /The season stood at 5–12 in Week 17, short of the goal set before Week 1: make the playoffs/
      )
    ).toBeInTheDocument();
  });

  it('words the losing streak reason', () => {
    render(<FiredScreen dismissal={makeDismissalView({ reason: 'losing_streak' })} />);

    expect(screen.getByText('Losing the locker room and the owner')).toBeInTheDocument();
  });

  it('shows the final trust values and the job score', () => {
    render(<FiredScreen dismissal={makeDismissalView()} />);

    const values = within(screen.getByRole('region', { name: 'Dismissal' }));
    expect(values.getByText('Owner').nextElementSibling).toHaveTextContent('21');
    expect(values.getByText('Fans').nextElementSibling).toHaveTextContent('38');
    expect(values.getByText('Locker room').nextElementSibling).toHaveTextContent('33');
    expect(values.getByText('Job score').nextElementSibling).toHaveTextContent('29');
  });

  it('shows each offer with its team, roster rank, record, start and goal', () => {
    render(<FiredScreen dismissal={makeDismissalView()} />);

    const [first, second] = screen.getAllByRole('listitem');
    expect(within(first!).getByText('Carolina Panthers')).toBeInTheDocument();
    expect(within(first!).getByText('NFC South')).toBeInTheDocument();
    expect(within(first!).getByText('24th')).toBeInTheDocument();
    expect(within(first!).getByText('6–11')).toBeInTheDocument();
    expect(within(first!).getByText('50')).toBeInTheDocument();
    expect(within(first!).getByText('Finish above .500')).toBeInTheDocument();
    expect(within(first!).getByRole('img', { name: 'Carolina Panthers' })).toBeInTheDocument();
    expect(within(second!).getByText('AFC East')).toBeInTheDocument();
    expect(screen.getByText(/2 teams want you/)).toBeInTheDocument();
  });

  it('takes the offer of the button pressed and goes to the Central', async () => {
    acceptJobOffer.mockResolvedValue({ ok: true, data: { teamId: 'team-nyj' } });
    render(<FiredScreen dismissal={makeDismissalView()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Take the New York Jets job' }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith(gamePaths.dashboard));
    expect(acceptJobOffer).toHaveBeenCalledWith({ offerId: 'offer-2' });
  });

  it('stays on the screen and says why when the offer is refused', async () => {
    acceptJobOffer.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'There is no open offer like that.',
    });
    render(<FiredScreen dismissal={makeDismissalView()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Take the Carolina Panthers job' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('There is no open offer like that.');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('sets the team names in the body font', () => {
    render(<FiredScreen dismissal={makeDismissalView()} />);

    expect(screen.getByText('Carolina Panthers').className).not.toContain('font-display');
  });
});
