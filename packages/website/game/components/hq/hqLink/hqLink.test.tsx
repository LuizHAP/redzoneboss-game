import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { HqLink } from './hqLink';

import { gamePaths } from '@game/navigation/gamePaths';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

describe("a Central block's link", () => {
  it('counts the block it was used from', () => {
    render(<HqLink to={gamePaths.standings} label="Standings" feature="central.division_table" />);

    fireEvent.click(screen.getByRole('link', { name: /Standings/ }));

    expect(trackEvent).toHaveBeenCalledWith('feature_used', { feature: 'central.division_table' });
  });
});
