import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { ThemeProvider } from 'next-themes';

import { SITE_CONFIG } from '@/lib/constants';
import './globals.css';
import { isPresent } from '@/lib/isPresent';

const defaultUrl = isPresent(process.env.VERCEL_URL)
  ? `https://${process.env.VERCEL_URL}`
  : SITE_CONFIG.url;

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
};

const geistSans = Geist({
  variable: '--font-geist-sans',
  display: 'swap',
  subsets: ['latin'],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={`${geistSans.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
