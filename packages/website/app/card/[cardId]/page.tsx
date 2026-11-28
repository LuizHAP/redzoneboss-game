import { seasonCardText } from '@endzone/shared/utils/seasonCardText';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { readPublicSeasonCard } from '@game/server/data/seasonCard/readPublicSeasonCard';
import type { PublicSeasonCard } from '@game/server/data/seasonCard/types';
import { readSessionUserId } from '@game/server/session/readSessionUserId';

import { SeasonCardPage } from '@/components/seasonCardPage/seasonCardPage';
import { SITE_CONFIG } from '@/lib/constants';
import { isGameOpen } from '@/lib/gameAvailability';
import { seasonCardImageAlt } from '@/lib/seasonCard/seasonCardImageAlt';
import {
  seasonCardImagePath,
  seasonCardPath,
  seasonCardPlayHref,
} from '@/lib/seasonCard/seasonCardLinks';

interface SeasonCardRouteProps {
  params: Promise<{ cardId: string }>;
}

// The proxy already answered a true 404 for an unknown card; this covers one deleted since.
async function readCard(params: SeasonCardRouteProps['params']): Promise<PublicSeasonCard> {
  const card = await readPublicSeasonCard((await params).cardId);
  if (card === null) notFound();
  return card;
}

export async function generateMetadata({ params }: SeasonCardRouteProps): Promise<Metadata> {
  const card = await readCard(params);
  const text = seasonCardText(card.facts);
  const page = seasonCardPath(card.id);
  const image = seasonCardImagePath(card.id, 'square');
  const shared = { title: text.metaTitle, description: text.metaDescription };
  return {
    ...shared,
    alternates: { canonical: page },
    robots: { index: false, follow: false },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: SITE_CONFIG.name,
      url: `${SITE_CONFIG.url}${page}`,
      ...shared,
      images: [
        {
          url: image,
          width: 1080,
          height: 1080,
          type: 'image/png',
          alt: seasonCardImageAlt(card.facts),
        },
      ],
    },
    twitter: { card: 'summary_large_image', ...shared, images: [image] },
  };
}

export default async function SeasonCardRoute({ params }: SeasonCardRouteProps) {
  const card = await readCard(params);
  const [sessionUserId, gameOpen] = await Promise.all([readSessionUserId(), isGameOpen()]);
  return (
    <SeasonCardPage
      cardId={card.id}
      year={card.facts.year}
      username={card.facts.username}
      imageAlt={seasonCardImageAlt(card.facts)}
      text={seasonCardText(card.facts)}
      playHref={seasonCardPlayHref(gameOpen, card.facts.year)}
      isOwner={sessionUserId !== null && sessionUserId === card.ownerId}
      signedIn={sessionUserId !== null}
    />
  );
}
