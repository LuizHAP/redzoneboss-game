import { OFFER_REASONS } from '@endzone/shared/types/market';
import { describe, expect, it } from 'vitest';

import { bannerOf, outcomeOf } from './offerOutcome';

const context = { name: 'Darius Webb', cap: 301_100_000 };

describe('what an offer answer tells the coach', () => {
  it('has a banner for every refusal reason the league can give', () => {
    for (const reason of OFFER_REASONS) {
      const banner = bannerOf({ kind: 'refused', reason, missing: 1_900_000 }, context);
      expect(banner.title).not.toBe('');
      expect(banner.tone).toBe(reason === 'interest_low' ? 'mid' : 'bad');
    }
  });

  it('says how much the cap is passed by', () => {
    expect(
      bannerOf({ kind: 'refused', reason: 'no_cap_space', missing: 1_900_000 }, context)
    ).toEqual({
      tone: 'bad',
      title: 'No cap space',
      text: 'This offer puts the payroll $1.90M over the $301.10M cap. Lower the salary, or release a player to free space.',
    });
  });

  it('tells the salary, the years and the list of a signing', () => {
    const accepted = outcomeOf({
      accepted: true,
      salary: 9_400_000,
      years: 3,
      squad: 'practice_squad',
    });

    expect(bannerOf(accepted, context)).toEqual({
      tone: 'good',
      title: 'Signed',
      text: 'Darius Webb joins your team on $9.40M a year for 3 years. He is on the practice squad and shows in the Roster now.',
    });
  });

  it('keeps the missing amount of a refusal, and drops it when there is none', () => {
    expect(outcomeOf({ accepted: false, reason: 'no_cap_space', missing: 5 })).toEqual({
      kind: 'refused',
      reason: 'no_cap_space',
      missing: 5,
    });
    expect(outcomeOf({ accepted: false, reason: 'interest_low' })).toEqual({
      kind: 'refused',
      reason: 'interest_low',
    });
  });
});
