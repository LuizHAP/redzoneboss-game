import type { TopSectionProps } from './types';

import { Eyebrow } from '@/components/eyebrow/eyebrow';
import { GameButton } from '@/components/gameButton/gameButton';
import { SignupForm } from '@/components/signupForm/signupForm';
import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { getSiteCopy } from '@/lib/siteCopy/getSiteCopy';
import { cn } from '@/lib/utils';

const TOP_BACKGROUND = {
  backgroundImage: [
    'repeating-linear-gradient(90deg, transparent 0, transparent 119px, rgba(255, 255, 255, 0.035) 119px, rgba(255, 255, 255, 0.035) 120px)',
    'radial-gradient(ellipse 70% 60% at 50% 115%, rgba(220, 38, 38, 0.3), transparent 70%)',
  ].join(', '),
};

const CTA = 'h-[52px] font-display text-[17px] tracking-[0.12em]';

export function TopSection({ lang, game }: TopSectionProps) {
  const t = getSiteCopy(lang);

  return (
    <section
      id="top"
      className="border-b border-site-rule bg-site-page px-5"
      style={TOP_BACKGROUND}
    >
      <div className="mx-auto grid max-w-[1200px] grid-cols-[repeat(auto-fit,minmax(min(100%,400px),1fr))] items-center gap-12 pb-16 pt-14 min-[760px]:pb-28 min-[760px]:pt-24">
        <div className="flex flex-col gap-5">
          <Eyebrow withRule>{t.eyebrow}</Eyebrow>
          <h1 className="m-0 font-display text-[52px] font-semibold uppercase leading-[0.95] text-white min-[760px]:text-[84px]">
            {t.h1a}
            <br />
            <span className="text-site-red">{t.h1b}</span>
          </h1>
          <p className="m-0 max-w-[520px] text-lg text-site-lede [text-wrap:pretty]">{t.lede}</p>
          <div className="mt-1.5 flex flex-wrap gap-3">
            <a
              href="#signup"
              className={cn(siteButtonVariants({ tone: 'red' }), CTA, 'px-[26px] font-semibold')}
            >
              {t.ctaJoin}
            </a>
            {game === null ? (
              <a
                href="#preview"
                className={cn(
                  siteButtonVariants({ tone: 'outline' }),
                  CTA,
                  'px-[22px] font-medium'
                )}
              >
                {t.ctaSee}
              </a>
            ) : (
              <GameButton lang={lang} hasSession={game.hasSession} placement="top" />
            )}
          </div>
        </div>
        <div
          id="signup"
          className="rounded-lg border border-t-[3px] border-site-edge border-t-site-amber bg-site-surface p-7 shadow-[0_30px_80px_rgba(0,0,0,0.5)]"
        >
          <SignupForm lang={lang} />
        </div>
      </div>
    </section>
  );
}
