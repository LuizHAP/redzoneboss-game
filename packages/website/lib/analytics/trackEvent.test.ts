import posthog from 'posthog-js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { trackEvent } from './trackEvent';

vi.mock('posthog-js', () => ({ default: { __loaded: false, capture: vi.fn() } }));

afterEach(() => {
  posthog.__loaded = false;
  vi.clearAllMocks();
});

describe('sending an event from the browser', () => {
  it('sends a catalog event with its properties once PostHog is loaded', () => {
    posthog.__loaded = true;

    trackEvent('live_speed_changed', { speed: 'fast' });
    trackEvent('live_paused');

    expect(posthog.capture).toHaveBeenCalledWith('live_speed_changed', { speed: 'fast' });
    expect(posthog.capture).toHaveBeenCalledWith('live_paused', undefined);
  });

  it('does nothing where PostHog has no key and never loaded', () => {
    trackEvent('feature_used', { feature: 'header.theme_switch' });

    expect(posthog.capture).not.toHaveBeenCalled();
  });

  it('takes only catalog events with their declared properties', () => {
    // @ts-expect-error a name the catalog does not have
    trackEvent('made_up_event');
    // @ts-expect-error a server event cannot leave the browser
    trackEvent('game_finished', {} as never);
    // @ts-expect-error a property the event does not declare
    trackEvent('live_speed_changed', { speed: 'fast', extra: 1 });

    expect(posthog.capture).not.toHaveBeenCalled();
  });
});
