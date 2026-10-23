import type { Metadata, Viewport } from 'next';
import { Barlow, Oswald } from 'next/font/google';
import { Suspense } from 'react';

import { PlayerGameShell } from '@game/components/playerGameShell/playerGameShell';

import { GameLeagueIdentity } from '@/components/gameLeagueIdentity/gameLeagueIdentity';
import { PostHogPageView, PostHogProvider } from '@/components/postHogProvider/postHogProvider';

export const metadata: Metadata = {
  title: 'Redzone Boss',
  description:
    'Redzone Boss - The Gridiron Strategy Simulator. A deep-dive American Football management simulation built for the modern strategist.',
  openGraph: {
    title: 'Redzone Boss',
    description: 'The Gridiron Strategy Simulator - American Football management simulation',
  },
  robots: {
    index: false,
    follow: false,
  },
};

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

export default function GameLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={`game-shell ${barlow.variable} ${oswald.variable}`}>
      <PostHogProvider>
        <Suspense>
          <PostHogPageView />
        </Suspense>
        <Suspense>
          <GameLeagueIdentity>
            <PlayerGameShell>{children}</PlayerGameShell>
          </GameLeagueIdentity>
        </Suspense>
      </PostHogProvider>
    </div>
  );
}
