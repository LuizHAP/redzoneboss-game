'use client';

import type { DashboardScreenProps } from './types';

import { HqPage } from '@game/components/hq/hqPage/hqPage';

export function DashboardScreen({
  bracket = null,
  agenda,
  employedOffer = null,
  readId,
  seasonCard,
}: DashboardScreenProps) {
  return (
    <HqPage
      bracket={bracket}
      agenda={agenda}
      employedOffer={employedOffer}
      readId={readId}
      seasonCard={seasonCard}
    />
  );
}
