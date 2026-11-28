import Link from 'next/link';

import { CardOpenedEvent } from './components/cardOpenedEvent/cardOpenedEvent';
import { OwnerControls } from './components/ownerControls/ownerControls';
import type { SeasonCardPageProps } from './types';

import { Eyebrow } from '@/components/eyebrow/eyebrow';
import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { Wordmark } from '@/components/wordmark/wordmark';
import { seasonCardImagePath } from '@/lib/seasonCard/seasonCardLinks';
import { cn } from '@/lib/utils';

const FOOTER = 'Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times.';
const LEDE =
  'Um card de Redzone Boss, o simulador de futebol americano em que você é GM e head coach.';

export function SeasonCardPage({
  cardId,
  year,
  username,
  imageAlt,
  text,
  playHref,
  isOwner,
  signedIn,
}: SeasonCardPageProps) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-site-rule bg-site-header px-8 min-[760px]:px-10">
        <div className="mx-auto flex h-14 max-w-[620px] items-center justify-between gap-4">
          <Link href="/" aria-label="Redzone Boss">
            <Wordmark size="footer" />
          </Link>
          {isOwner && (
            <span className="truncate text-[13px] text-site-body">{`Você entrou como ${username}`}</span>
          )}
        </div>
      </header>
      <main className="flex-1 bg-[radial-gradient(ellipse_70%_50%_at_50%_110%,rgba(220,38,38,0.22),transparent_70%)]">
        <div className="mx-auto flex max-w-[620px] flex-col gap-5 min-[760px]:gap-7 min-[760px]:py-10">
          <img
            src={seasonCardImagePath(cardId, 'square')}
            alt={imageAlt}
            width={1080}
            height={1080}
            className="aspect-square w-full border-y border-site-edge shadow-[0_30px_80px_rgba(0,0,0,0.5)] min-[760px]:w-[520px] min-[760px]:rounded-lg min-[760px]:border"
          />
          <div className="flex flex-col gap-4 px-5 pb-8 min-[760px]:p-0">
            <Eyebrow>{`TEMPORADA ${year}`}</Eyebrow>
            <h1 className="m-0 font-display text-[28px] font-semibold uppercase leading-none text-white min-[760px]:text-[36px]">
              {text.headline}
            </h1>
            <p className="m-0 text-[15px] leading-[1.55] text-site-body">{LEDE}</p>
            <Link
              href={playHref}
              className={cn(
                siteButtonVariants({ tone: 'red' }),
                'h-[52px] self-start px-[26px] font-display text-[17px] font-semibold uppercase tracking-[0.12em]'
              )}
            >
              Jogar
            </Link>
            {isOwner && <OwnerControls cardId={cardId} year={year} />}
          </div>
        </div>
      </main>
      <footer className="border-t border-site-rule px-8 py-5 text-xs leading-normal text-[#8f8585] min-[760px]:px-10">
        <div className="mx-auto max-w-[620px]">
          {FOOTER}{' '}
          <Link href="/privacy" className="text-site-lede underline">
            Política de privacidade
          </Link>
        </div>
      </footer>
      <CardOpenedEvent cardId={cardId} isOwner={isOwner} signedIn={signedIn} />
    </div>
  );
}
