import { describe, expect, it } from 'vitest';

import { renewContract } from './renewContract';

describe('renewContract', () => {
  it('takes a year off a running contract', () => {
    expect(renewContract(4, 25)).toBe(3);
    expect(renewContract(2, 34)).toBe(1);
  });

  it('renews an expiring contract for fewer years the older the player', () => {
    expect(renewContract(1, 26)).toBe(3);
    expect(renewContract(1, 31)).toBe(2);
    expect(renewContract(1, 35)).toBe(1);
  });
});
