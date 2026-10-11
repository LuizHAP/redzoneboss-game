import { Barlow, Oswald } from 'next/font/google';

import type { SiteShellProps } from './types';

const barlow = Barlow({
  weight: ['400', '600'],
  subsets: ['latin'],
  variable: '--font-site-sans',
  display: 'swap',
});

const oswald = Oswald({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export function SiteShell({ children }: SiteShellProps) {
  return (
    <div
      className={`site-shell ${barlow.variable} ${oswald.variable} min-h-screen bg-site-page font-site text-base leading-normal text-site-text [color-scheme:dark]`}
    >
      {children}
    </div>
  );
}
