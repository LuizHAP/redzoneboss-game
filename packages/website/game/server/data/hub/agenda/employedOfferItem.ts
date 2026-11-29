import type { AgendaLinkItem, AgendaSource } from './types';

import { gamePaths } from '@game/navigation/gamePaths';

export function employedOfferItem({ employedOffer }: AgendaSource): AgendaLinkItem | null {
  if (employedOffer == null || employedOffer.status !== 'waiting') return null;
  return {
    kind: 'link',
    type: 'job_offer',
    title: `Job offer: ${employedOffer.team.name}`,
    reason: 'They fired their coach. Answer before the season ends',
    tone: 'normal',
    cta: 'Offer',
    to: gamePaths.jobOffer,
    feature: 'central.job_offer',
  };
}
