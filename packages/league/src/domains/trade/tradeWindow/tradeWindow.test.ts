import { describe, expect, it } from 'vitest';

import { tradeWindow } from './tradeWindow';

describe('tradeWindow', () => {
  it('is open through week 9 and closes after it', () => {
    expect(tradeWindow('regular', 1)).toEqual({
      state: 'open',
      deadlineWeek: 9,
      closesThisWeek: false,
      weeksLeft: 9,
    });
    expect(tradeWindow('regular', 9)).toEqual({
      state: 'open',
      deadlineWeek: 9,
      closesThisWeek: true,
      weeksLeft: 1,
    });
    expect(tradeWindow('regular', 10).state).toBe('closed');
    expect(tradeWindow('regular', 10).weeksLeft).toBe(0);
  });

  it('treats a season before week 1 as week 1', () => {
    expect(tradeWindow('regular', 0).weeksLeft).toBe(9);
    expect(tradeWindow('regular', null).state).toBe('open');
  });

  it('is closed in the playoffs', () => {
    expect(tradeWindow('playoffs', 19).state).toBe('closed');
  });

  it.each(['upcoming', 'preseason', 'completed'])('is open in the offseason (%s)', (status) => {
    expect(tradeWindow(status, 22)).toEqual({
      state: 'open',
      deadlineWeek: 9,
      closesThisWeek: false,
      weeksLeft: null,
    });
  });
});
