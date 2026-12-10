import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { ThemeProvider } from 'next-themes';

import { MvdIdCapture } from '@/components/mvdIdCapture/mvdIdCapture';
import { SITE_CONFIG } from '@/lib/constants';
import './globals.css';

// The production domain, not VERCEL_URL: that is each deployment's own *.vercel.app address, and
// canonical and share-image URLs must point at the real site.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),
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
        <MvdIdCapture />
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
