/**
 * BackgroundGameSimulation Service Tests
 */

import { describe, it, expect } from 'vitest';

import { getPlayInterval, formatTimeRemaining, formatPossessionTime } from './simulationControl';

describe('simulationControl', () => {
  describe('getPlayInterval', () => {
    it('returns correct interval for fast speed', () => {
      expect(getPlayInterval('fast')).toBe(500);
    });

    it('returns correct interval for normal speed', () => {
      expect(getPlayInterval('normal')).toBe(2000);
    });

    it('returns correct interval for slow speed', () => {
      expect(getPlayInterval('slow')).toBe(4000);
    });
  });

  describe('formatTimeRemaining', () => {
    it('formats seconds correctly', () => {
      expect(formatTimeRemaining(45)).toBe('0:45');
    });

    it('formats minutes and seconds correctly', () => {
      expect(formatTimeRemaining(125)).toBe('2:05');
    });

    it('formats full quarter correctly', () => {
      expect(formatTimeRemaining(900)).toBe('15:00');
    });

    it('pads seconds with leading zero', () => {
      expect(formatTimeRemaining(62)).toBe('1:02');
    });

    it('handles zero seconds', () => {
      expect(formatTimeRemaining(0)).toBe('0:00');
    });

    it('formats large time values correctly', () => {
      expect(formatTimeRemaining(3665)).toBe('61:05');
    });
  });

  describe('formatPossessionTime', () => {
    it('formats seconds only for short times', () => {
      expect(formatPossessionTime(30)).toBe('30s');
    });

    it('formats seconds for 59 seconds', () => {
      expect(formatPossessionTime(59)).toBe('59s');
    });

    it('formats minutes and seconds for 60 seconds', () => {
      expect(formatPossessionTime(60)).toBe('1:00');
    });

    it('formats minutes and seconds correctly', () => {
      expect(formatPossessionTime(125)).toBe('2:05');
    });

    it('pads seconds with leading zero', () => {
      expect(formatPossessionTime(62)).toBe('1:02');
    });

    it('handles zero seconds', () => {
      expect(formatPossessionTime(0)).toBe('0s');
    });

    it('formats long possession times', () => {
      expect(formatPossessionTime(300)).toBe('5:00');
    });
  });
});
