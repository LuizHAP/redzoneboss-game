import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { FranchiseProvider, useFranchise } from './franchise';

const auth = vi.hoisted(() => ({ user: null as { id: string } | null, isLoading: false }));
vi.mock('./auth', () => ({
  useAuth: () => ({ user: auth.user, isLoading: auth.isLoading, isConfigured: true }),
}));
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
const chooseTeam = vi.fn();
const leaveTeam = vi.fn();
vi.mock('@game/server/actions/me/chooseTeam', () => ({
  chooseTeam: (input: unknown) => chooseTeam(input),
}));
vi.mock('@game/server/actions/me/leaveTeam', () => ({ leaveTeam: () => leaveTeam() }));
const trackGameEvent = vi.fn();
vi.mock('@game/lib/analytics/gameAnalytics', () => ({
  trackGameEvent: (...args: unknown[]) => trackGameEvent(...args),
}));

const GB = {
  id: 'GB',
  name: 'Packers',
  city: 'Green Bay',
  abbreviation: 'GB',
  conference: 'NFC' as const,
  division: 'North' as const,
  primaryColor: '#203731',
  secondaryColor: '#FFB612',
};
const CHI = { ...GB, id: 'CHI', name: 'Bears', city: 'Chicago', abbreviation: 'CHI' };

let serverTeam: typeof GB | null = null;

function Shell({ children }: { children: ReactNode }) {
  return <FranchiseProvider team={serverTeam}>{children}</FranchiseProvider>;
}

function renderFranchise(team: typeof GB | null) {
  serverTeam = team;
  return renderHook(() => useFranchise(), { wrapper: Shell });
}

describe("the player's franchise in the browser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.user = { id: 'user-1' };
    auth.isLoading = false;
    chooseTeam.mockResolvedValue({ ok: true, data: CHI });
    leaveTeam.mockResolvedValue({ ok: true, data: null });
  });

  it('starts from the team the server read for the page', () => {
    const { result } = renderFranchise(GB);

    expect(result.current.selectedFranchise?.id).toBe('GB');
    expect(result.current.isLoading).toBe(false);
    expect(result.current.hasSelectedFranchise).toBe(true);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('follows the team when the server renders the page again', () => {
    const { result, rerender } = renderFranchise(GB);

    serverTeam = CHI;
    rerender();

    expect(result.current.selectedFranchise?.id).toBe('CHI');
  });

  it('chooses and leaves the team through the Server Actions, never naming the player', async () => {
    const { result } = renderFranchise(GB);

    await act(() => result.current.selectFranchise(CHI));
    expect(chooseTeam).toHaveBeenCalledWith({ teamId: 'CHI' });
    expect(result.current.selectedFranchise?.id).toBe('CHI');
    expect(trackGameEvent).toHaveBeenCalledWith('franchise_chosen', { teamId: 'CHI' });

    await act(() => result.current.clearFranchise());
    expect(leaveTeam).toHaveBeenCalledOnce();
    expect(result.current.selectedFranchise).toBeNull();
  });

  it('says so and keeps the saved team when the server refuses the choice', async () => {
    chooseTeam.mockResolvedValue({ ok: false, error: 'not_signed_in' });
    const { result } = renderFranchise(null);

    await act(() => expect(result.current.selectFranchise(CHI)).rejects.toThrow(/not_signed_in/));

    expect(result.current.error).toBe('Failed to save franchise selection');
    expect(result.current.selectedFranchise).toBeNull();
    expect(trackGameEvent).not.toHaveBeenCalled();
  });

  it('has no franchise for a browser that is not signed in', () => {
    auth.user = null;
    const { result } = renderFranchise(GB);

    expect(result.current.selectedFranchise).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });
});
