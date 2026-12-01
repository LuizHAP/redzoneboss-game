import { Suspense } from 'react';

import { GameButtonSlot } from '@/components/gameButtonSlot/gameButtonSlot';
import { HighlightsNavLink } from '@/components/highlightsNavLink/highlightsNavLink';
import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { Wordmark } from '@/components/wordmark/wordmark';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';
import { cn } from '@/lib/utils';

const NAV_LINK = 'text-site-lede transition-colors hover:text-white';
const NEWSLETTER = 'hidden h-[38px] px-4 min-[760px]:inline-flex';

export function SiteHeader() {
  const t = getSiteCopy();
  const newsletter = (tone: 'red' | 'outline', weight: string) => (
    <a href="/#signup" className={cn(siteButtonVariants({ tone }), NEWSLETTER, weight)}>
      {t.navCta}
    </a>
  );
  const newsletterOpen = newsletter('outline', 'font-medium');
  const newsletterClosed = newsletter('red', 'font-semibold');

  return (
    <header className="sticky top-0 z-10 border-b border-site-rule bg-site-header px-5">
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4">
        <a href="/#top" aria-label="Redzone Boss">
          <Wordmark />
        </a>
        <nav className="flex items-center gap-5 font-display text-sm tracking-[0.1em]">
          <div className="hidden items-center gap-5 min-[760px]:flex">
            <a href="/#preview" className={NAV_LINK}>
              {t.navPreview}
            </a>
            <a href="/#features" className={NAV_LINK}>
              {t.navFeatures}
            </a>
            <Suspense>
              <HighlightsNavLink className={NAV_LINK} />
            </Suspense>
            <a href="/#faq" className={NAV_LINK}>
              {t.faqTitle}
            </a>
          </div>
          <Suspense fallback={newsletterClosed}>
            <GameButtonSlot
              placement="header"
              secondary={newsletterOpen}
              closed={newsletterClosed}
            />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
