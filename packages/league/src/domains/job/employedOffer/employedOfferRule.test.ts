import { describe, expect, it } from 'vitest';

import { chooseEmployedOffer, employedOfferWanted } from './employedOfferRule';
import { EMPLOYED_OFFER } from '../jobThresholds/jobThresholds';

const wanted = { score: EMPLOYED_OFFER.MIN_SCORE, openDismissal: false, newFirings: 3 };

describe('employedOfferWanted', () => {
  it('wants an offer at the minimum score and not under it', () => {
    expect(employedOfferWanted(wanted)).toBe(true);
    expect(employedOfferWanted({ ...wanted, score: EMPLOYED_OFFER.MIN_SCORE - 1 })).toBe(false);
  });

  it('wants none for a dismissed career or a Black Monday with no new firing', () => {
    expect(employedOfferWanted({ ...wanted, openDismissal: true })).toBe(false);
    expect(employedOfferWanted({ ...wanted, newFirings: 0 })).toBe(false);
  });
});

describe('chooseEmployedOffer', () => {
  const fired = ['team-a', 'team-b', 'team-c', 'team-d', 'team-e'];

  it('gives the same team for the same seed, in any order of the list', () => {
    const first = chooseEmployedOffer('career:season', fired);

    expect(chooseEmployedOffer('career:season', [...fired].reverse())).toBe(first);
    expect(chooseEmployedOffer('career:season', fired)).toBe(first);
  });

  it('always picks one of the fired teams and spreads over them across seeds', () => {
    const picks = new Set(
      Array.from({ length: 200 }, (_, i) => chooseEmployedOffer(`career:${i}`, fired))
    );

    expect([...picks].every((team) => fired.includes(team))).toBe(true);
    expect(picks.size).toBe(fired.length);
  });
});
