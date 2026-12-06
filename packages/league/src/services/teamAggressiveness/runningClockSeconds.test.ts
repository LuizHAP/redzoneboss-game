import { describe, expect, it } from 'vitest';

import { runningClockSeconds } from './runningClockSeconds';

describe('runningClockSeconds', () => {
  it('takes seconds off for aggressive and adds them for conservative', () => {
    expect(runningClockSeconds('aggressive', 25, 600)).toBeLessThan(25);
    expect(runningClockSeconds('conservative', 25, 600)).toBeGreaterThan(25);
  });

  it('keeps the seconds for balanced and for no level', () => {
    expect(runningClockSeconds('balanced', 25, 600)).toBe(25);
    expect(runningClockSeconds(undefined, 25, 600)).toBe(25);
  });

  it('never drops a running-clock play below 13 seconds', () => {
    expect(runningClockSeconds('aggressive', 15, 600)).toBe(13);
    expect(runningClockSeconds('aggressive', 13, 600)).toBe(13);
  });

  it('never adds past the end of the period', () => {
    expect(runningClockSeconds('conservative', 25, 28)).toBe(28);
    expect(runningClockSeconds('conservative', 25, 10)).toBe(25);
  });
});
