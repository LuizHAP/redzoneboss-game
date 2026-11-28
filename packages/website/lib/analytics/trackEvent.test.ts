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

  it('sends at once, past the batch queue, when asked, for a page about to close', () => {
    posthog.__loaded = true;
    const properties = {
      duration_seconds: 95,
      games_started: 1,
      games_finished: 0,
      last_screen: 'roster',
    } as const;

    trackEvent('session_ended', properties, { sendInstantly: true });

    expect(posthog.capture).toHaveBeenCalledWith('session_ended', properties, {
      send_instantly: true,
    });
  });

  it('takes the option only after the properties of an event that has them', () => {
    const properties = {
      duration_seconds: 1,
      games_started: 0,
      games_finished: 0,
      last_screen: 'entry',
    } as const;
    // @ts-expect-error an event without properties takes no option
    trackEvent('live_paused', { sendInstantly: true });
    // @ts-expect-error an option trackEvent does not have
    trackEvent('session_ended', properties, { transport: 'sendBeacon' });
    // @ts-expect-error the option in place of the properties
    trackEvent('session_ended', { sendInstantly: true });

    expect(posthog.capture).not.toHaveBeenCalled();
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
