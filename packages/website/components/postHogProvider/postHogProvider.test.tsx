// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const init = vi.fn();

vi.mock('posthog-js', () => ({ default: { __loaded: false, init } }));
vi.mock('posthog-js/react', () => ({
  PostHogProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const { PostHogProvider } = await import('./postHogProvider');

afterEach(() => {
  cleanup();
  init.mockReset();
  vi.unstubAllEnvs();
});

describe('PostHogProvider', () => {
  it('loads PostHog with exception autocapture on', () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_test');

    render(<PostHogProvider>page</PostHogProvider>);

    expect(init).toHaveBeenCalledOnce();
    expect(init).toHaveBeenCalledWith(
      'phc_test',
      expect.objectContaining({ capture_exceptions: true })
    );
  });

  it('loads nothing where the key is missing', () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', '');

    render(<PostHogProvider>page</PostHogProvider>);

    expect(init).not.toHaveBeenCalled();
  });
});
