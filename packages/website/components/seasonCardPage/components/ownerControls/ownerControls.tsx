'use client';

import { deleteFailureText } from './deleteFailureText';
import type { OwnerControlsProps } from './types';

import { CardShareControls } from '@game/components/seasonCard/cardShareControls/cardShareControls';
import { DeleteCardAction } from '@game/components/seasonCard/deleteCardAction/deleteCardAction';

import { siteButtonVariants } from '@/components/siteButton/siteButtonVariants';
import { siteBarlow, siteOswald } from '@/components/siteShell/siteFonts';
import { cn } from '@/lib/utils';

const LABELS = {
  downloadSquare: 'Baixar quadrado',
  downloadStory: 'Baixar stories',
  copyLink: 'Copiar link',
  copied: 'Link copiado',
  copyFallback: 'Copie este link',
};
const DELETE_LABELS = {
  open: 'Apagar card',
  title: 'Apagar este card?',
  body: 'O link para de funcionar: quem tiver o link vê uma página não encontrada. Você pode criar outro card depois.',
  cancel: 'Cancelar',
  confirm: 'Apagar card',
  failed: 'O card não foi apagado.',
};
// The dialog opens in a portal outside the page's shell, so it brings the site's fonts and the dark
// colours itself: the game's theme colours are light there.
const DIALOG = {
  content: cn(
    siteBarlow.variable,
    siteOswald.variable,
    'border-site-edge bg-site-surface font-site text-site-text [color-scheme:dark]'
  ),
  title: 'text-white',
  body: 'text-site-body',
  cancel: 'border-site-outline bg-transparent text-site-text hover:bg-site-page hover:text-white',
  confirm: 'bg-site-red text-white hover:bg-site-red-hover',
};
const BUTTON = cn(siteButtonVariants({ tone: 'outline' }), 'h-[42px] px-4 font-medium');

export function OwnerControls({ cardId, year }: OwnerControlsProps) {
  return (
    <div className="mt-2 flex flex-col gap-3 border-t border-site-divider pt-5">
      <div className="font-display text-[13px] tracking-[0.16em] text-site-body">
        SÓ VOCÊ VÊ ISTO
      </div>
      <CardShareControls
        cardId={cardId}
        year={year}
        place="card_page"
        labels={LABELS}
        buttonClassName={BUTTON}
      />
      <DeleteCardAction
        card={{ id: cardId, year }}
        place="card_page"
        labels={DELETE_LABELS}
        buttonClassName={cn(
          siteButtonVariants(),
          'h-[42px] self-start border border-[#7f1d1d] px-4 font-medium text-site-error hover:border-site-error-edge'
        )}
        dialogClassNames={DIALOG}
        failureText={deleteFailureText}
      />
    </div>
  );
}
