import Link from 'next/link';

import { Eyebrow } from '@/components/eyebrow/eyebrow';
import { Footer } from '@/components/footer/footer';
import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { SiteShell } from '@/components/siteShell/siteShell';
import { Wordmark } from '@/components/wordmark/wordmark';
import { SITE_CONFIG } from '@/lib/constants';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';
import { cn } from '@/lib/utils';

export default function NotFound() {
  const t = getSiteCopy();

  return (
    <SiteShell>
      <title>{`${t.nfTitle} | ${SITE_CONFIG.name}`}</title>
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-site-rule bg-site-header px-5">
          <div className="mx-auto flex h-[68px] max-w-[1200px] items-center">
            <Link href="/" aria-label="Redzone Boss">
              <Wordmark />
            </Link>
          </div>
        </header>
        <main className="flex-1 px-5">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start gap-5 py-24 min-[760px]:py-32">
            <Eyebrow withRule>{t.nfEyebrow}</Eyebrow>
            <h1 className="m-0 font-display text-[44px] font-semibold uppercase leading-[0.95] text-white min-[760px]:text-[64px]">
              {t.nfTitle}
            </h1>
            <p className="m-0 max-w-[520px] text-lg text-site-lede">{t.nfBody}</p>
            <Link
              href="/"
              className={cn(
                siteButtonVariants({ tone: 'red' }),
                'mt-1.5 h-[52px] px-[26px] font-display text-[17px] font-semibold tracking-[0.12em]'
              )}
            >
              {t.nfBack}
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    </SiteShell>
  );
}
