import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const scheduled: (() => Promise<void>)[] = [];
const capture = vi.fn();
const shutdown = vi.fn(async () => {});
const created = vi.fn();

vi.unmock('@game/server/analytics/captureServerEvent');
vi.mock('next/server', () => ({ after: (task: () => Promise<void>) => scheduled.push(task) }));
vi.mock('posthog-node', () => ({
  PostHog: class {
    constructor(...args: unknown[]) {
      created(...args);
    }
    capture = capture;
    shutdown = shutdown;
  },
}));

const { captureServerEvent } = await import('./captureServerEvent');

async function runScheduled(): Promise<void> {
  for (const task of scheduled.splice(0)) await task();
}

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_test');
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  scheduled.length = 0;
});

describe('sending an event from the server', () => {
  it('sends it after the response, as the account, with the person properties the dashboards use', async () => {
    captureServerEvent(
      { authUserId: 'auth-1', admin: false, invited: true, teamId: 'team-kc' },
      'week_advanced',
      { week: 4, via: 'card', playoff: false, out_of_playoffs: false }
    );
    expect(capture).not.toHaveBeenCalled();

    await runScheduled();

    expect(created).toHaveBeenCalledWith('phc_test', {
      host: 'https://us.i.posthog.com',
      flushAt: 1,
      flushInterval: 0,
    });
    expect(capture).toHaveBeenCalledWith({
      distinctId: 'auth-1',
      event: 'week_advanced',
      properties: {
        week: 4,
        via: 'card',
        playoff: false,
        out_of_playoffs: false,
        $set: { is_admin: false, invited: true, team_id: 'team-kc' },
      },
    });
    expect(shutdown).toHaveBeenCalledOnce();
  });

  it('leaves out the person properties it does not know', async () => {
    captureServerEvent({ authUserId: 'auth-1' }, 'game_login', { method: 'google' });
    await runScheduled();

    expect(capture).toHaveBeenCalledWith({
      distinctId: 'auth-1',
      event: 'game_login',
      properties: { method: 'google', $set: {} },
    });
  });

  it('does nothing where the PostHog key is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', '');

    captureServerEvent({ authUserId: 'auth-1' }, 'username_chosen');
    await runScheduled();

    expect(scheduled).toHaveLength(0);
    expect(created).not.toHaveBeenCalled();
  });

  it('keeps a PostHog failure away from the player', async () => {
    shutdown.mockRejectedValueOnce(new Error('PostHog is down'));
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

    captureServerEvent({ authUserId: 'auth-1' }, 'username_chosen');

    await expect(runScheduled()).resolves.toBeUndefined();
    expect(logged).toHaveBeenCalledWith(
      '[analytics] username_chosen was not sent:',
      expect.any(Error)
    );
  });
});
