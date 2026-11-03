import 'server-only';

import { PostHog } from 'posthog-node';

import { isPresent } from '@/lib/isPresent';

// One client per send: a serverless function may freeze once it answers, so nothing is kept
// between requests and every send flushes at once.
export function postHogServerClient(key: string): PostHog {
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  return new PostHog(key, {
    host: isPresent(host) ? host : 'https://us.i.posthog.com',
    flushAt: 1,
    flushInterval: 0,
  });
}
