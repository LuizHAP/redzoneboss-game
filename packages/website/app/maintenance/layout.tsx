import type { Metadata } from 'next';
import { Oswald } from 'next/font/google';
import { Suspense } from 'react';

export const metadata: Metadata = {
  title: 'Jogo em manutenção · Redzone Boss',
  robots: { index: false, follow: false },
};

const oswald = Oswald({
  weight: ['700'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export default function MaintenanceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`${oswald.variable} min-h-screen bg-admin-page`}>
      <Suspense>{children}</Suspense>
    </div>
  );
}
