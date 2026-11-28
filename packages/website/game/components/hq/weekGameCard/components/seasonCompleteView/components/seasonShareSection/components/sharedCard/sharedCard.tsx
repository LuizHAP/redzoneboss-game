import type { SharedCardProps } from './types';

import { CardShareControls } from '@game/components/seasonCard/cardShareControls/cardShareControls';
import { DeleteCardAction } from '@game/components/seasonCard/deleteCardAction/deleteCardAction';
import { useSeasonCardShare } from '@game/hooks/useSeasonCardShare/useSeasonCardShare';

import { seasonCardImagePath } from '@/lib/seasonCard/seasonCardLinks';

const LABELS = {
  downloadSquare: 'Download square',
  downloadStory: 'Download stories',
  copyLink: 'Copy link',
  copied: 'Copied',
  copyFallback: 'Copy this link',
};
const DELETE_LABELS = {
  open: 'Delete card',
  title: 'Delete this card?',
  body: 'The link stops working: anyone who has it sees a page not found. You can create a new card afterwards.',
  cancel: 'Cancel',
  confirm: 'Delete card',
  failed: 'The card was not deleted.',
};

function shortLink(shareUrl: string, id: string): string {
  const host = shareUrl === '' ? '' : new URL(shareUrl).host;
  return `${host}/card/${id.slice(0, 5)}…${id.slice(-4)}`;
}

export function SharedCard({ card }: SharedCardProps) {
  const { shareUrl } = useSeasonCardShare(card, 'central');

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <img
        src={seasonCardImagePath(card.id, 'square')}
        alt={`Your ${card.year} season card`}
        width={1080}
        height={1080}
        className="aspect-square w-full shrink-0 rounded-md border sm:w-[220px]"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <p className="break-all text-xs text-muted-foreground">{shortLink(shareUrl, card.id)}</p>
        <CardShareControls cardId={card.id} year={card.year} place="central" labels={LABELS} />
        <DeleteCardAction
          card={card}
          place="central"
          labels={DELETE_LABELS}
          buttonClassName="h-9 text-sm font-semibold text-destructive hover:underline"
        />
      </div>
    </div>
  );
}
