import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FranchiseScreen } from './franchiseScreen';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import { FranchiseProvider } from '@game/lib/franchise';
import type { Franchise } from '@game/server/data/league/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/lib/auth', () => ({
  useAuth: () => ({ user: { id: 'user-1' }, isLoading: false, isConfigured: true }),
}));
const chooseTeam = vi.fn();
vi.mock('@game/server/actions/me/chooseTeam', () => ({
  chooseTeam: (input: unknown) => chooseTeam(input),
}));

const REFUSAL = 'You started 5 franchises in the last 24 hours. Try again in about 4 hours.';
const PACKERS: Franchise = {
  id: 'team-1',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  conference: 'NFC',
  division: 'North',
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
  stadiumId: 'stadium-1',
};
const DETAILS = { ...PACKERS, stadium: null, roster: [] };

function franchiseScreen(teamDetails: typeof DETAILS | null = DETAILS) {
  return <FranchiseScreen franchises={[PACKERS]} teamDetails={teamDetails} careerDeleted={false} />;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  chooseTeam.mockResolvedValue({ ok: false, error: 'not_allowed', message: REFUSAL });
});

describe('a team pick refused by a career limit', () => {
  it('closes the team details and shows the refusal on the screen', async () => {
    const user = userEvent.setup();
    render(<FranchiseProvider team={null}>{franchiseScreen()}</FranchiseProvider>);

    await user.click(await screen.findByTestId('select-franchise-button'));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent(REFUSAL);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('is gone when the player comes back to the screen later', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <FranchiseProvider team={null}>{franchiseScreen()}</FranchiseProvider>
    );
    await user.click(await screen.findByTestId('select-franchise-button'));
    await screen.findByRole('alert');

    rerender(
      <FranchiseProvider team={null}>
        <div />
      </FranchiseProvider>
    );
    rerender(<FranchiseProvider team={null}>{franchiseScreen(null)}</FranchiseProvider>);

    expect(screen.getByTestId('franchise-page')).toBeInTheDocument();
    expect(screen.queryByText(REFUSAL)).not.toBeInTheDocument();
  });
});
