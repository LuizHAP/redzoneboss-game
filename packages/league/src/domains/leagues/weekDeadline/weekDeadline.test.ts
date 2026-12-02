import { describe, expect, it } from 'vitest';

import { nextDeadline } from './weekDeadline';

const at = (iso: string, minutesOfDay: number, timeZone: string) =>
  nextDeadline({ openedAt: new Date(iso), minutesOfDay, timeZone }).toISOString();

const NINE_PM = 1260;

describe('nextDeadline', () => {
  it('lands on 21:00 local in America/Sao_Paulo', () => {
    expect(at('2026-06-10T12:00:00Z', NINE_PM, 'America/Sao_Paulo')).toBe(
      '2026-06-11T00:00:00.000Z'
    );
  });

  it('gives a week opened at 14:59 the same evening and one opened at 15:00 too (6-hour rule)', () => {
    expect(at('2026-06-10T17:59:00Z', NINE_PM, 'America/Sao_Paulo')).toBe(
      '2026-06-11T00:00:00.000Z'
    );
    expect(at('2026-06-10T18:00:00Z', NINE_PM, 'America/Sao_Paulo')).toBe(
      '2026-06-11T00:00:00.000Z'
    );
    expect(at('2026-06-10T18:01:00Z', NINE_PM, 'America/Sao_Paulo')).toBe(
      '2026-06-12T00:00:00.000Z'
    );
  });

  it('moves a week opened at 20:00 to the next day', () => {
    expect(at('2026-06-10T23:00:00Z', NINE_PM, 'America/Sao_Paulo')).toBe(
      '2026-06-12T00:00:00.000Z'
    );
  });

  it('follows Europe/Oslo across both DST changes', () => {
    expect(at('2026-03-28T10:00:00Z', NINE_PM, 'Europe/Oslo')).toBe('2026-03-28T20:00:00.000Z');
    expect(at('2026-03-28T20:00:00Z', NINE_PM, 'Europe/Oslo')).toBe('2026-03-29T19:00:00.000Z');
    expect(at('2026-10-24T20:00:00Z', NINE_PM, 'Europe/Oslo')).toBe('2026-10-25T20:00:00.000Z');
  });

  it('handles a half-hour offset in Asia/Kolkata', () => {
    expect(at('2026-06-10T00:00:00Z', NINE_PM, 'Asia/Kolkata')).toBe('2026-06-10T15:30:00.000Z');
  });

  it('takes the first instant after a spring-forward gap', () => {
    expect(at('2026-03-28T12:00:00Z', 150, 'Europe/Oslo')).toBe('2026-03-29T01:00:00.000Z');
  });

  it('takes the first of a repeated hour', () => {
    expect(at('2026-10-24T12:00:00Z', 150, 'Europe/Oslo')).toBe('2026-10-25T00:30:00.000Z');
  });
});
