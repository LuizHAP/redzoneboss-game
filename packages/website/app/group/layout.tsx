import type { Viewport } from 'next';
import { Barlow, Oswald } from 'next/font/google';
import { Suspense } from 'react';

import { AccountOriginCapture } from '@/components/accountOriginCapture/accountOriginCapture';
import { InviteHeader } from '@/components/groupInvitePage/components/inviteHeader/inviteHeader';
import { PostHogPageView, PostHogProvider } from '@/components/postHogProvider/postHogProvider';

export const viewport: Viewport = {
  themeColor: '#dc2626',
};

const barlow = Barlow({
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-game-sans',
  display: 'swap',
});

const oswald = Oswald({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export default function GroupInviteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`game-shell ${barlow.variable} ${oswald.variable}`}>
      <AccountOriginCapture />
      <PostHogProvider>
        <Suspense>
          <PostHogPageView />
        </Suspense>
        <InviteHeader />
        <Suspense>{children}</Suspense>
      </PostHogProvider>
    </div>
  );
}
