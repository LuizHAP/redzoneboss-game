import { describe, expect, it } from 'vitest';

import { ACCOUNT_ORIGIN_ENABLED } from './accountOriginSwitch';

describe("the switch that keeps the account's first-visit origin", () => {
  it('ships off, until the privacy policy covers it', () => {
    expect(ACCOUNT_ORIGIN_ENABLED).toBe(false);
  });
});
