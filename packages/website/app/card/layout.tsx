import { Suspense } from 'react';

import { AccountOriginCapture } from '@/components/accountOriginCapture/accountOriginCapture';
import { PostHogPageView, PostHogProvider } from '@/components/postHogProvider/postHogProvider';
import { SiteShell } from '@/components/siteShell/siteShell';

export default function CardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <AccountOriginCapture />
      <PostHogProvider>
        <Suspense>
          <PostHogPageView />
        </Suspense>
        <SiteShell>
          <Suspense>{children}</Suspense>
        </SiteShell>
      </PostHogProvider>
    </>
  );
}
