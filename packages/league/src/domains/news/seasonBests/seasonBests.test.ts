import { describe, expect, it } from 'vitest';

import { noBests, performanceSubject, seasonBestsBefore } from './seasonBests';

describe('seasonBestsBefore', () => {
  it('takes the highest value per stat from the weeks before', () => {
    const keys = [
      `s1:2:performance:${performanceSubject('g1', 'p1', 'passingYards', 410)}`,
      `s1:3:record:${performanceSubject('g2', 'p2', 'passingYards', 432)}`,
      `s1:4:performance:${performanceSubject('g3', 'p3', 'rushingYards', 160)}`,
      `s1:5:record:${performanceSubject('g4', 'p4', 'passingYards', 500)}`,
      's1:3:result:g9',
    ];

    expect(seasonBestsBefore(keys, 5)).toEqual({
      ...noBests(),
      passingYards: 432,
      rushingYards: 160,
    });
  });
});
