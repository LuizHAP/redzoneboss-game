import { API_BASE_URL } from '@endzone/shared/constants/app';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { JSX } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { Route } from './profile';

import { server } from '@/__tests__/mocks/server';

/**
 * Characterization tests for the profile route.
 *
 * Added alongside three fire-and-forget fixes here: the Save Profile, Replay Tutorial
 * and Save Settings buttons all had an async handler passed straight into a void-typed
 * onClick. Each is now an arrow wrapper with `void`. Nothing about what runs changes,
 * so every assertion below holds identically before and after.
 */

const mockNavigate = vi.fn();
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useNavigate: () => mockNavigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

const auth = {
  user: { id: 'user-1', email: 'coach@example.com' } as Record<string, string> | null,
  isLoading: false,
  isConfigured: true,
};
const onboarding = { resetTutorial: vi.fn(), startTutorial: vi.fn() };
vi.mock('@/lib/auth', () => ({ useAuth: () => auth }));
vi.mock('@/lib/onboarding', () => ({ useOnboarding: () => onboarding }));

const ProfilePage = (Route as unknown as { options: { component: () => JSX.Element } }).options
  .component;

const PROFILE = {
  user: {
    id: 'user-1',
    username: 'coach',
    email: 'coach@example.com',
    displayName: 'Coach',
  },
  settings: {
    autoSave: true,
    difficulty: 'normal',
    simulationSpeed: 'normal',
    theme: 'dark',
  },
};

let profilePuts = 0;
let settingsPuts = 0;

function mockProfileApis() {
  profilePuts = 0;
  settingsPuts = 0;
  server.use(
    http.get(`${API_BASE_URL}/users/user-1/profile`, () =>
      HttpResponse.json({ success: true, data: PROFILE })
    ),
    http.put(`${API_BASE_URL}/users/user-1/profile`, () => {
      profilePuts += 1;
      return HttpResponse.json({ success: true, data: { user: PROFILE.user } });
    }),
    http.put(`${API_BASE_URL}/users/user-1/settings`, () => {
      settingsPuts += 1;
      return HttpResponse.json({ success: true, data: { settings: PROFILE.settings } });
    })
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  auth.user = { id: 'user-1', email: 'coach@example.com' };
  auth.isLoading = false;
  auth.isConfigured = true;
  onboarding.resetTutorial.mockResolvedValue(undefined);
  mockNavigate.mockResolvedValue(undefined);
  mockProfileApis();
});

describe('page load', () => {
  it('renders the loaded profile', async () => {
    render(<ProfilePage />);

    expect(await screen.findByTestId('profile-card')).toBeInTheDocument();
    expect(screen.getByTestId('username-value')).toHaveTextContent('coach');
  });
});

describe('save profile', () => {
  it('PUTs the profile when Save is clicked', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await screen.findByTestId('profile-card');
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    await waitFor(() => expect(profilePuts).toBe(1));
  });

  it('leaves edit mode and reports success', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await screen.findByTestId('profile-card');
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    expect(await screen.findByTestId('success-message')).toBeInTheDocument();
  });

  it('surfaces an error when the PUT fails', async () => {
    server.use(
      http.put(`${API_BASE_URL}/users/user-1/profile`, () =>
        HttpResponse.json({ success: false, error: { message: 'nope' } }, { status: 400 })
      )
    );
    const user = userEvent.setup();
    render(<ProfilePage />);
    await screen.findByTestId('profile-card');
    await user.click(screen.getByTestId('edit-profile-button'));

    await user.click(await screen.findByTestId('save-profile-button'));

    expect(await screen.findByTestId('error-message')).toBeInTheDocument();
  });
});

describe('save settings', () => {
  it('PUTs the settings when Save is clicked', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await screen.findByTestId('profile-card');
    await user.click(await screen.findByTestId('edit-settings-button'));

    await user.click(await screen.findByTestId('save-settings-button'));

    await waitFor(() => expect(settingsPuts).toBe(1));
  });
});

describe('replay tutorial', () => {
  it('resets the tutorial, goes to the dashboard, then restarts it', async () => {
    const user = userEvent.setup();
    render(<ProfilePage />);
    await screen.findByTestId('profile-card');

    await user.click(await screen.findByTestId('replay-tutorial-button'));

    await waitFor(() => expect(onboarding.resetTutorial).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith({ to: '/dashboard' }));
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
    render(<ProfilePage />);
    await screen.findByTestId('profile-card');

    await user.click(await screen.findByTestId('replay-tutorial-button'));

    await waitFor(() => expect(onboarding.resetTutorial).toHaveBeenCalled());
    expect(mockNavigate).not.toHaveBeenCalled();
    expect(onboarding.startTutorial).not.toHaveBeenCalled();
  });
});
