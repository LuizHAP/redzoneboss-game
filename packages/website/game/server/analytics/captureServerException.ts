import 'server-only';

import { waitUntil } from '@vercel/functions';
import type { Instrumentation } from 'next';

import { postHogCookieDistinctId } from './postHogCookieDistinctId';
import { postHogServerClient } from './postHogServerClient';

import { isPresent } from '@/lib/isPresent';

type OnRequestErrorArguments = Parameters<Instrumentation.onRequestError>;

async function send(
  key: string,
  [error, request, context]: OnRequestErrorArguments
): Promise<void> {
  try {
    const client = postHogServerClient(key);
    client.captureException(error, postHogCookieDistinctId(request.headers.cookie, key), {
      $current_url: request.path,
      request_method: request.method,
      route_path: context.routePath,
      route_type: context.routeType,
      render_source: context.renderSource,
    });
    await client.shutdown();
  } catch (failure) {
    console.error('[analytics] a server exception was not sent:', failure);
  }
}

// The failed request never waits on PostHog; waitUntil keeps the function alive until the send
// settles.
export function captureServerException(...args: OnRequestErrorArguments): void {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!isPresent(key)) return;
  waitUntil(send(key, args));
}
