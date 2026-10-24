import type { Metadata } from 'next';
import { Oswald } from 'next/font/google';
import { Suspense } from 'react';

import { AdminFrame } from '@admin/components/adminFrame/adminFrame';

export const metadata: Metadata = {
  title: 'Admin · Redzone Boss',
  robots: { index: false, follow: false },
};

const oswald = Oswald({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`${oswald.variable} min-h-screen bg-admin-page`}>
      <Suspense>
        <AdminFrame>{children}</AdminFrame>
      </Suspense>
    </div>
  );
}
