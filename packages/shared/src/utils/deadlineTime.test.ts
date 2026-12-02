import { describe, expect, it } from 'vitest';

import { formatDeadlineTime, isTimeZone, parseDeadlineTime } from './deadlineTime';

describe('deadlineTime', () => {
  it('parses HH:MM into minutes after midnight', () => {
    expect(parseDeadlineTime('21:00')).toBe(1260);
    expect(parseDeadlineTime('00:00')).toBe(0);
    expect(parseDeadlineTime('23:59')).toBe(1439);
  });

  it('rejects a malformed time', () => {
    expect(parseDeadlineTime('24:00')).toBeNull();
    expect(parseDeadlineTime('9:5')).toBeNull();
    expect(parseDeadlineTime('')).toBeNull();
  });

  it('formats minutes as HH:MM', () => {
    expect(formatDeadlineTime(1260)).toBe('21:00');
    expect(formatDeadlineTime(65)).toBe('01:05');
  });

  it('accepts real time zones and rejects the rest', () => {
    expect(isTimeZone('America/Sao_Paulo')).toBe(true);
    expect(isTimeZone('Europe/Oslo')).toBe(true);
    expect(isTimeZone('UTC')).toBe(true);
    expect(isTimeZone('Mars/Base')).toBe(false);
    expect(isTimeZone('A'.repeat(65))).toBe(false);
  });
});
