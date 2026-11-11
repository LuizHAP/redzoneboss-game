import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { ProfileScreen } from './profileScreen';

import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';
import type { Profile } from '@game/server/data/me/types';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

const onboarding = { resetTutorial: vi.fn(), startTutorial: vi.fn() };
vi.mock('@game/lib/onboarding', () => ({ useOnboarding: () => onboarding }));

const updateProfile = vi.fn();
const updateSettings = vi.fn();
vi.mock('@game/server/actions/me/updateProfile', () => ({
  updateProfile: (input: unknown) => updateProfile(input),
}));
vi.mock('@game/server/actions/me/updateSettings', () => ({
  updateSettings: (input: unknown) => updateSettings(input),
}));

const PROFILE: Profile = {
  user: {
    id: 'user-1',
    username: 'coach',
    email: 'coach@example.com',
    displayName: 'Coach',
    avatarUrl: null,
    createdAt: '2026-10-01T12:00:00.000Z',
    updatedAt: '2026-10-01T12:00:00.000Z',
    lastLoginAt: null,
  },
  favoriteTeam: null,
  settings: {
    theme: 'dark',
    soundEnabled: true,
    notificationsEnabled: true,
    autoSaveEnabled: true,
    difficultyLevel: 'pro',
    gameSpeed: 'normal',
  },
  rankingVisible: true,
};

beforeEach(() => {
  vi.clearAllMocks();
  resetNavigation();
  onboarding.resetTutorial.mockResolvedValue(undefined);
  updateProfile.mockResolvedValue({ ok: true, data: { ...PROFILE.user, username: 'head_coach' } });
  updateSettings.mockResolvedValue({ ok: true, data: { ...PROFILE.settings, gameSpeed: 'fast' } });
});

describe('page load', () => {
  it('renders the profile the page read', () => {
    render(<ProfileScreen profile={PROFILE} />);

    expect(screen.getByTestId('profile-card')).toBeInTheDocument();
    expect(screen.getByTestId('username-value')).toHaveTextContent('coach');
  });

  it('shows the favorite team without offering to change it', () => {
    const favoriteTeam = {
      id: 'GB',
      name: 'Packers',
      city: 'Green Bay',
      abbreviation: 'GB',
      conference: 'NFC',
      division: 'North',
      primaryColor: '#203731',
      secondaryColor: '#FFB612',
    } as const;
    render(<ProfileScreen profile={{ ...PROFILE, favoriteTeam }} />);

    expect(screen.getByTestId('team-name')).toHaveTextContent('Green Bay Packers');
    expect(screen.queryByRole('button', { name: 'Change Team' })).not.toBeInTheDocument();
  });
});

describe('save profile', () => {
  it('saves the form through the action, naming no player', async () => {
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    await waitFor(() =>
      expect(updateProfile).toHaveBeenCalledWith({
        username: 'coach',
        email: 'coach@example.com',
        displayName: 'Coach',
      })
    );
    expect(await screen.findByTestId('username-value')).toHaveTextContent('head_coach');
  });

  it('leaves edit mode and reports success', async () => {
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    expect(await screen.findByTestId('success-message')).toBeInTheDocument();
  });

  it("shows the server's reason when the save is refused", async () => {
    updateProfile.mockResolvedValue({
      ok: false,
      error: 'invalid_input',
      message: "Username 'coach' is already taken",
    });
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    expect(await screen.findByTestId('error-message')).toHaveTextContent(
      "Username 'coach' is already taken"
    );
  });
});

describe('save settings', () => {
  it('saves the settings through the action', async () => {
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);
    await user.click(await screen.findByTestId('edit-settings-button'));

    await user.click(await screen.findByTestId('save-settings-button'));

    await waitFor(() => expect(updateSettings).toHaveBeenCalledWith(PROFILE.settings));
    expect(await screen.findByTestId('success-message')).toBeInTheDocument();
  });
});

describe('replay tutorial', () => {
  it('resets the tutorial, goes to the dashboard, then restarts it', async () => {
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);

    await user.click(await screen.findByTestId('replay-tutorial-button'));

    await waitFor(() => expect(onboarding.resetTutorial).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/play/dashboard'));
    await waitFor(() =>
      expect(onboarding.startTutorial).toHaveBeenCalledWith(
        'franchise-selection',
        'franchise-welcome'
      )
    );
  });

  // resetTutorial is awaited before navigating, so a failure there must stop the flow
  // rather than dropping the user on the dashboard with stale tutorial state.
  it('does not navigate when resetTutorial rejects', async () => {
    onboarding.resetTutorial.mockRejectedValue(new Error('reset failed'));
    const user = userEvent.setup();
    render(<ProfileScreen profile={PROFILE} />);

    await user.click(await screen.findByTestId('replay-tutorial-button'));

    await waitFor(() => expect(onboarding.resetTutorial).toHaveBeenCalled());
    expect(router.push).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(onboarding.startTutorial).not.toHaveBeenCalled();
  });
});
