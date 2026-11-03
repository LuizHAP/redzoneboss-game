'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import posthog from 'posthog-js';
import { PostHogProvider as PHProvider } from 'posthog-js/react';
import { useEffect } from 'react';

import { trackEvent } from '@/lib/analytics/trackEvent';
import { isPresent } from '@/lib/isPresent';

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
      const posthogHost = isPresent(process.env.NEXT_PUBLIC_POSTHOG_HOST)
        ? process.env.NEXT_PUBLIC_POSTHOG_HOST
        : 'https://us.i.posthog.com';

      if (isPresent(posthogKey)) {
        if (!posthog.__loaded) {
          posthog.init(posthogKey, {
            api_host: posthogHost,
            capture_exceptions: true,
            loaded: (posthog) => {
              if (process.env.NODE_ENV === 'development') {
                posthog.debug();
              }
            },
          });
        }
      }
    }
  }, []);

  if (!isPresent(process.env.NEXT_PUBLIC_POSTHOG_KEY)) {
    return <>{children}</>;
  }

  return <PHProvider client={posthog}>{children}</PHProvider>;
}

export function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (pathname && typeof window !== 'undefined') {
      let url = window.origin + pathname;
      if (searchParams?.toString()) {
        url = `${url}?${searchParams.toString()}`;
      }
      trackEvent('$pageview', { $current_url: url });
    }
  }, [pathname, searchParams]);

  return null;
}
