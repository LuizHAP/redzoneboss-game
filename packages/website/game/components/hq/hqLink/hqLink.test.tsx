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

  it('keeps its default classes and applies the one it is given', () => {
    const { rerender } = render(
      <HqLink to={gamePaths.standings} label="Standings" feature="central.division_table" />
    );
    expect(screen.getByRole('link', { name: /Standings/ }).className).toContain('text-primary');

    rerender(
      <HqLink
        to={gamePaths.standings}
        label="Standings"
        feature="central.division_table"
        className="min-h-11"
      />
    );
    const link = screen.getByRole('link', { name: /Standings/ });
    expect(link).toHaveClass('min-h-11');
    expect(link.className).toContain('text-primary');
  });
});
