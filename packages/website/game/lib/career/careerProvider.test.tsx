import type { HubSnapshot } from '@endzone/shared/types/hub';
import { act, render, screen } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { CareerHub } from './careerHub';
import { CareerProvider, useCareer } from './careerProvider';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, router } from '@game/__tests__/mocks/nextNavigation';

let mockTeamId: string | null = 'team-gb';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

vi.mock('@game/lib/franchise', () => ({
  useFranchise: () => ({ selectedFranchise: mockTeamId === null ? null : { id: mockTeamId } }),
}));

function Probe() {
  const { snapshot, status, error, reload } = useCareer();
  return (
    <div>
      <span data-testid="status">{status}</span>
      <span data-testid="team">{snapshot?.team.id ?? 'none'}</span>
      <span data-testid="error">{error ?? 'none'}</span>
      <button onClick={() => void reload()}>reload</button>
    </div>
  );
}

function renderWithPage(hub: HubSnapshot | null | undefined) {
  return render(
    <CareerProvider>
      {hub !== undefined && <CareerHub snapshot={hub} />}
      <Probe />
    </CareerProvider>
  );
}

const gbHub = () => {
  const hub = makeHubSnapshot();
  return { ...hub, team: { ...hub.team, id: 'team-gb' } };
};

describe('CareerProvider', () => {
  beforeEach(() => {
    mockTeamId = 'team-gb';
    resetNavigation();
    vi.clearAllMocks();
  });

  it('is idle without a franchise', () => {
    mockTeamId = null;
    renderWithPage(undefined);

    expect(screen.getByTestId('status')).toHaveTextContent('idle');
  });

  it('is loading until a career page hands it the hub it read', () => {
    renderWithPage(undefined);

    expect(screen.getByTestId('status')).toHaveTextContent('loading');
  });

  it("serves the hub the page read for the player's team", () => {
    renderWithPage(gbHub());

    expect(screen.getByTestId('status')).toHaveTextContent('ready');
    expect(screen.getByTestId('team')).toHaveTextContent('team-gb');
  });

  it("waits for the page's next read when the hub is another team's", () => {
    const hub = gbHub();
    renderWithPage({ ...hub, team: { ...hub.team, id: 'team-chi' } });

    expect(screen.getByTestId('status')).toHaveTextContent('loading');
    expect(screen.getByTestId('team')).toHaveTextContent('none');
  });

  it('reports an error when the page found no hub', () => {
    renderWithPage(null);

    expect(screen.getByTestId('status')).toHaveTextContent('error');
    expect(screen.getByTestId('error')).not.toHaveTextContent('none');
  });

  it('reloads by reading the page again on the server', async () => {
    renderWithPage(gbHub());

    await act(async () => {
      screen.getByText('reload').click();
    });

    expect(router.refresh).toHaveBeenCalledOnce();
  });
});
