import type { SiteFrameProps } from './types';

import { Footer } from '@/components/footer/footer';
import { SiteHeader } from '@/components/siteHeader/siteHeader';

export function SiteFrame({ children }: SiteFrameProps) {
  return (
    <>
      <SiteHeader />
      <main>{children}</main>
      <Footer />
    </>
  );
}
