import { Barlow, Oswald } from 'next/font/google';

export const siteBarlow = Barlow({
  weight: ['400', '600'],
  subsets: ['latin'],
  variable: '--font-site-sans',
  display: 'swap',
});

export const siteOswald = Oswald({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});
