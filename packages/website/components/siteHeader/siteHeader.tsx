import type { SiteHeaderProps } from './types';

import { GameButton } from '@/components/gameButton/gameButton';
import { LanguageSwitch } from '@/components/languageSwitch/languageSwitch';
import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { Wordmark } from '@/components/wordmark/wordmark';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';
import { cn } from '@/lib/utils';

const NAV_LINK = 'text-site-lede transition-colors hover:text-white';

export function SiteHeader({ lang, game }: SiteHeaderProps) {
  const t = getSiteCopy(lang);

  return (
    <header className="sticky top-0 z-10 border-b border-site-rule bg-site-header px-5">
      <div className="mx-auto flex h-[68px] max-w-[1200px] items-center justify-between gap-4">
        <a href="#top" aria-label="Redzone Boss">
          <Wordmark />
        </a>
        <nav className="flex items-center gap-5 font-display text-sm tracking-[0.1em]">
          <div className="hidden items-center gap-5 min-[760px]:flex">
            <a href="#preview" className={NAV_LINK}>
              {t.navPreview}
            </a>
            <a href="#features" className={NAV_LINK}>
              {t.navFeatures}
            </a>
            <a href="#faq" className={NAV_LINK}>
              {t.faqTitle}
            </a>
          </div>
          <LanguageSwitch lang={lang} />
          {game !== null && (
            <div className="hidden min-[760px]:flex">
              <GameButton lang={lang} hasSession={game.hasSession} placement="header" />
            </div>
          )}
          <a
            href="#signup"
            className={cn(
              siteButtonVariants({ tone: 'red' }),
              'hidden h-[38px] px-4 font-semibold min-[760px]:inline-flex'
            )}
          >
            {t.navCta}
          </a>
        </nav>
      </div>
    </header>
  );
}
