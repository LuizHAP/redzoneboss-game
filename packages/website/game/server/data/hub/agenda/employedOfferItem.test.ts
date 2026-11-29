import { describe, expect, it } from 'vitest';

import { employedOfferItem } from './employedOfferItem';
import type { AgendaSource } from './types';

import { makeEmployedOffer } from '@game/__tests__/mocks/employedOffer';
import { makeHubSnapshot } from '@game/__tests__/mocks/hubSnapshot';
import { gamePaths } from '@game/navigation/gamePaths';

const source = (employedOffer: AgendaSource['employedOffer']): AgendaSource => ({
  ...makeHubSnapshot(),
  firstGamePending: false,
  employedOffer,
});

describe('the job offer agenda row', () => {
  it('links the offer screen while the offer waits', () => {
    expect(employedOfferItem(source(makeEmployedOffer()))).toEqual({
      kind: 'link',
      type: 'job_offer',
      title: 'Job offer: Panthers',
      reason: 'They fired their coach. Answer before the season ends',
      tone: 'normal',
      cta: 'Offer',
      to: gamePaths.jobOffer,
      feature: 'central.job_offer',
    });
  });

  it('has no row for a taken offer or no offer', () => {
    expect(employedOfferItem(source(makeEmployedOffer({ status: 'taken' })))).toBeNull();
    expect(employedOfferItem(source(null))).toBeNull();
  });
});
