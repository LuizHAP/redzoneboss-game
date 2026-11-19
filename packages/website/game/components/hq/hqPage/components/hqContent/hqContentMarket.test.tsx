import { screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { HqContent } from './hqContent';
import type { HqContentProps } from './types';

import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { renderInDemoLeague } from '@game/__tests__/utils/renderInDemoLeague';

vi.mock('next/navigation', () => import('@game/__tests__/mocks/nextNavigation'));

describe('HQ market block', () => {
  it("shows the market block with the snapshot's cap space, linking to the market", () => {
    const snapshot = makeHubSnapshot({
      market: { window: 'in_season', space: 12_340_000, freeAgentCount: 37 },
    }) as HqContentProps['snapshot'];

    renderInDemoLeague(
      <HqContent
        snapshot={snapshot}
        cardActions={{
          onOpenGame: vi.fn(),
          onAdvance: vi.fn(),
          isAdvancing: false,
          advanceMessage: '',
          failure: null,
        }}
      />
    );

    expect(screen.getByRole('heading', { name: 'Market' })).toBeInTheDocument();
    expect(screen.getByText('$12.34M')).toBeInTheDocument();
    expect(screen.getByText('37')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open market/ })).toHaveAttribute(
      'href',
      '/play/market'
    );
  });
});
