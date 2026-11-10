import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JobViewTracker } from './jobViewTracker';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

beforeEach(() => {
  trackEvent.mockClear();
});

describe('the job view tracker', () => {
  it('counts the job page as a view and as the feature used, once', () => {
    const { rerender } = render(<JobViewTracker source="job_page" status="stable" />);
    rerender(<JobViewTracker source="job_page" status="stable" />);

    expect(trackEvent.mock.calls).toEqual([
      ['job_status_viewed', { source: 'job_page', status: 'stable' }],
      ['feature_used', { feature: 'job_security' }],
    ]);
  });
});
