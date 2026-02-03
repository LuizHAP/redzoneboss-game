import { describe, it, expect } from 'vitest';

import { getPlayInterval, formatTimeRemaining, formatPossessionTime } from '../simulationControl';

describe('simulationControl', () => {
  describe('getPlayInterval', () => {
    it('should return 500ms for fast speed', () => {
      expect(getPlayInterval('fast')).toBe(500);
    });

    it('should return 2000ms for normal speed', () => {
      expect(getPlayInterval('normal')).toBe(2000);
    });

    it('should return 4000ms for slow speed', () => {
      expect(getPlayInterval('slow')).toBe(4000);
    });
  });

  describe('formatTimeRemaining', () => {
    it('should format seconds correctly', () => {
      expect(formatTimeRemaining(30)).toBe('0:30');
    });

    it('should format minutes correctly', () => {
      expect(formatTimeRemaining(120)).toBe('2:00');
    });

    it('should format minutes and seconds', () => {
      expect(formatTimeRemaining(150)).toBe('2:30');
    });

    it('should pad seconds with zero', () => {
      expect(formatTimeRemaining(125)).toBe('2:05');
    });
  });

  describe('formatPossessionTime', () => {
    it('should format seconds when less than 60', () => {
      expect(formatPossessionTime(30)).toBe('30s');
    });

    it('should format minutes when 60 or more', () => {
      expect(formatPossessionTime(60)).toBe('1:00');
    });

    it('should format minutes and seconds', () => {
      expect(formatPossessionTime(125)).toBe('2:05');
    });
  });
});
