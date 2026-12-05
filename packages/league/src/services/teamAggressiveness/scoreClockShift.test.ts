import { describe, expect, it } from 'vitest';

import { scoreClockShift } from './scoreClockShift';

type Case = { name: string; quarter: number; timeRemaining: number; magnitudes: number[] };

// Magnitudes for a lead or deficit of 3 (one score), 12 (two scores) and 20 (three scores).
const bands: Case[] = [
  { name: 'first quarter', quarter: 1, timeRemaining: 900, magnitudes: [0, 0, 0] },
  { name: 'second quarter, last minute', quarter: 2, timeRemaining: 30, magnitudes: [0, 0, 0] },
  { name: 'start of the 3rd quarter', quarter: 3, timeRemaining: 900, magnitudes: [0, 0, 1] },
  { name: 'end of the 3rd quarter', quarter: 3, timeRemaining: 1, magnitudes: [0, 0, 1] },
  { name: 'start of the 4th quarter', quarter: 4, timeRemaining: 900, magnitudes: [0, 1, 2] },
  { name: '4th quarter, 301 s left', quarter: 4, timeRemaining: 301, magnitudes: [0, 1, 2] },
  { name: '4th quarter, 300 s left', quarter: 4, timeRemaining: 300, magnitudes: [1, 2, 2] },
  { name: '4th quarter, 121 s left', quarter: 4, timeRemaining: 121, magnitudes: [1, 2, 2] },
  { name: '4th quarter, 120 s left', quarter: 4, timeRemaining: 120, magnitudes: [2, 2, 2] },
  { name: '4th quarter, 0 s left', quarter: 4, timeRemaining: 0, magnitudes: [2, 2, 2] },
];
const diffs = [3, 12, 20];

describe('scoreClockShift', () => {
  for (const band of bands) {
    describe(band.name, () => {
      diffs.forEach((diff, i) => {
        const magnitude = band.magnitudes[i] as number;
        it(`trails by ${diff}: ${magnitude}`, () => {
          expect(
            scoreClockShift({
              scoreDiff: -diff,
              quarter: band.quarter,
              timeRemaining: band.timeRemaining,
            })
          ).toBe(magnitude);
        });
        it(`leads by ${diff}: ${-magnitude}`, () => {
          expect(
            scoreClockShift({
              scoreDiff: diff,
              quarter: band.quarter,
              timeRemaining: band.timeRemaining,
            })
          ).toBe(magnitude === 0 ? 0 : -magnitude);
        });
      });
      it('a tied game is 0', () => {
        expect(
          scoreClockShift({
            scoreDiff: 0,
            quarter: band.quarter,
            timeRemaining: band.timeRemaining,
          })
        ).toBe(0);
      });
    });
  }

  describe('the score buckets', () => {
    const late = { quarter: 4, timeRemaining: 200 };
    it.each([
      [8, 1],
      [9, 2],
      [16, 2],
      [17, 2],
    ])('a lead of %i in the 4th quarter with 200 s left is %i', (diff, magnitude) => {
      expect(scoreClockShift({ scoreDiff: -diff, ...late })).toBe(magnitude);
    });

    it.each([
      [8, 0],
      [9, 1],
      [16, 1],
      [17, 2],
    ])('a deficit of %i early in the 4th quarter is %i', (diff, magnitude) => {
      expect(scoreClockShift({ scoreDiff: -diff, quarter: 4, timeRemaining: 800 })).toBe(magnitude);
    });

    it('16 and 17 differ in the 3rd quarter', () => {
      expect(scoreClockShift({ scoreDiff: -16, quarter: 3, timeRemaining: 500 })).toBe(0);
      expect(scoreClockShift({ scoreDiff: -17, quarter: 3, timeRemaining: 500 })).toBe(1);
    });
  });

  describe('overtime', () => {
    it('trailing is +2 at any time', () => {
      expect(scoreClockShift({ scoreDiff: -3, quarter: 5, timeRemaining: 600 })).toBe(2);
      expect(scoreClockShift({ scoreDiff: -3, quarter: 5, timeRemaining: 10 })).toBe(2);
    });

    it('leading is -1, and -2 with 120 s or less left', () => {
      expect(scoreClockShift({ scoreDiff: 3, quarter: 5, timeRemaining: 600 })).toBe(-1);
      expect(scoreClockShift({ scoreDiff: 3, quarter: 5, timeRemaining: 121 })).toBe(-1);
      expect(scoreClockShift({ scoreDiff: 3, quarter: 5, timeRemaining: 120 })).toBe(-2);
    });

    it('tied is 0', () => {
      expect(scoreClockShift({ scoreDiff: 0, quarter: 5, timeRemaining: 60 })).toBe(0);
    });

    it('a quarter above 5 reads as overtime', () => {
      expect(scoreClockShift({ scoreDiff: -3, quarter: 7, timeRemaining: 600 })).toBe(2);
      expect(scoreClockShift({ scoreDiff: 3, quarter: 7, timeRemaining: 100 })).toBe(-2);
    });
  });
});
