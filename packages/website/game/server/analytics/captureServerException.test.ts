import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const pending: Promise<unknown>[] = [];
const captureException = vi.fn();
const shutdown = vi.fn(async () => {});
const created = vi.fn();

vi.mock('@vercel/functions', () => ({
  waitUntil: (promise: Promise<unknown>) => pending.push(promise),
}));
vi.mock('posthog-node', () => ({
  PostHog: class {
    constructor(...args: unknown[]) {
      created(...args);
    }
    captureException = captureException;
    shutdown = shutdown;
  },
}));

const { captureServerException } = await import('./captureServerException');

const failure = new Error('advance failed');
const context = {
  routerKind: 'App Router',
  routePath: '/play/dashboard',
  routeType: 'action',
  revalidateReason: undefined,
} as const;

function request(cookie?: string) {
  return {
    path: '/play/dashboard',
    method: 'POST',
    headers: cookie === undefined ? {} : { cookie },
  };
}

const playerCookie = `ph_phc_test_posthog=${encodeURIComponent(JSON.stringify({ distinct_id: 'auth-1' }))}`;

beforeEach(() => {
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', 'phc_test');
  vi.stubEnv('NEXT_PUBLIC_POSTHOG_HOST', '');
});

afterEach(() => {
  vi.unstubAllEnvs();
  pending.length = 0;
});

describe('sending a failed server request to PostHog', () => {
  it('sends the error under the player in the cookie, with the request and the route', async () => {
    captureServerException(failure, request(playerCookie), context);
    expect(pending).toHaveLength(1);

    await Promise.all(pending);

    expect(created).toHaveBeenCalledWith('phc_test', {
      host: 'https://us.i.posthog.com',
      flushAt: 1,
      flushInterval: 0,
    });
    expect(captureException).toHaveBeenCalledWith(failure, 'auth-1', {
      $current_url: '/play/dashboard',
      request_method: 'POST',
      route_path: '/play/dashboard',
      route_type: 'action',
      render_source: undefined,
    });
    expect(shutdown).toHaveBeenCalledOnce();
  });

  it('sends it under no player when the request has no PostHog cookie', async () => {
    captureServerException(failure, request('theme=dark'), context);
    await Promise.all(pending);

    expect(captureException).toHaveBeenCalledWith(failure, undefined, expect.any(Object));
  });

  it('does nothing where the PostHog key is missing', () => {
    vi.stubEnv('NEXT_PUBLIC_POSTHOG_KEY', '');

    captureServerException(failure, request(playerCookie), context);

    expect(pending).toHaveLength(0);
    expect(created).not.toHaveBeenCalled();
  });

  it('keeps a PostHog failure away from the request', async () => {
    shutdown.mockRejectedValueOnce(new Error('PostHog is down'));
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});

    captureServerException(failure, request(), context);

    await expect(Promise.all(pending)).resolves.toBeDefined();
    expect(logged).toHaveBeenCalledWith(
      '[analytics] a server exception was not sent:',
      expect.any(Error)
    );
  });
});
