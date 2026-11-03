import { afterEach, describe, expect, it, vi } from 'vitest';

const captureServerException = vi.fn();

vi.mock('@game/server/analytics/captureServerException', () => ({ captureServerException }));

const { onRequestError } = await import('./instrumentation');

const failure = new Error('render failed');
const request = { path: '/play/roster', method: 'GET', headers: {} };
const context = {
  routerKind: 'App Router',
  routePath: '/play/roster',
  routeType: 'render',
  renderSource: 'react-server-components',
  revalidateReason: undefined,
} as const;

afterEach(() => {
  vi.unstubAllEnvs();
  captureServerException.mockReset();
});

describe('a request that fails on the server', () => {
  it('is reported on the Node runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'nodejs');

    await onRequestError(failure, request, context);

    expect(captureServerException).toHaveBeenCalledWith(failure, request, context);
  });

  it('is left alone on the edge runtime', async () => {
    vi.stubEnv('NEXT_RUNTIME', 'edge');

    await onRequestError(failure, request, context);

    expect(captureServerException).not.toHaveBeenCalled();
  });
});
