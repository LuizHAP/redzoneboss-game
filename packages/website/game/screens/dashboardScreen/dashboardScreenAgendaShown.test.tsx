import type { HubSnapshot } from '@endzone/shared/types/hub';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { DashboardScreen } from './dashboardScreen';

import { makeAgenda, makeLinkItem } from '@game/__tests__/mocks/agenda';
import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { resetNavigation, setPathname } from '@game/__tests__/mocks/nextNavigation';
import { CareerHub } from '@game/lib/career/careerHub';
import { CareerProvider } from '@game/lib/career/careerProvider';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));
vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));
vi.mock('@game/lib/franchise', () => ({
  useFranchise: () => ({ selectedFranchise: { id: 'team-gb' }, isLoading: false }),
}));

const agenda = makeAgenda([makeLinkItem()]);
const nextMacrotask = () => new Promise((resolve) => setTimeout(resolve, 0));
const shownWeeks = () =>
  trackEvent.mock.calls
    .filter(([name]) => name === 'agenda_shown')
    .map(([, properties]) => (properties as { week: number }).week);

function central(readId: string, snapshot?: HubSnapshot) {
  return (
    <CareerProvider>
      {snapshot !== undefined && <CareerHub snapshot={snapshot} />}
      <DashboardScreen agenda={agenda} readId={readId} />
    </CareerProvider>
  );
}

function weekSnapshot(week: number): HubSnapshot {
  const snapshot = makeHubSnapshot();
  return { ...snapshot, season: { ...snapshot.season!, currentWeek: week } };
}

beforeEach(() => {
  trackEvent.mockClear();
  resetNavigation();
  setPathname('/play/dashboard');
});

describe('agenda_shown on the Central', () => {
  it('is sent when the card shows after the placeholder, a macrotask later', async () => {
    const readId = crypto.randomUUID();
    const { rerender } = render(central(readId));
    expect(screen.getByTestId('hq-skeleton')).toBeInTheDocument();
    await nextMacrotask();

    rerender(central(readId, weekSnapshot(7)));

    await screen.findByRole('region', { name: 'This week' });
    expect(shownWeeks()).toEqual([7]);
  });

  it('is sent again when the new read and the new week arrive in separate renders', async () => {
    const first = crypto.randomUUID();
    const next = crypto.randomUUID();
    const { rerender } = render(central(first, weekSnapshot(7)));
    await screen.findByRole('region', { name: 'This week' });
    await nextMacrotask();

    rerender(central(next, weekSnapshot(7)));
    await nextMacrotask();
    rerender(central(next, weekSnapshot(8)));

    await screen.findByRole('region', { name: 'This week' });
    expect(shownWeeks()).toEqual([7, 8]);
  });
});
