import type { Metadata, Viewport } from 'next';
import { Barlow, Oswald } from 'next/font/google';

import { GameShell } from '@game/components/gameShell/gameShell';

export const metadata: Metadata = {
  title: 'Redzone Boss',
  description:
    'Redzone Boss - The Gridiron Strategy Simulator. A deep-dive American Football management simulation built for the modern strategist.',
  icons: { icon: '/logo.png' },
  openGraph: {
    title: 'Redzone Boss',
    description: 'The Gridiron Strategy Simulator - American Football management simulation',
    images: ['/logo.png'],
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
      <GameShell>{children}</GameShell>
    </div>
  );
}
