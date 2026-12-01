import { describe, expect, it } from 'vitest';

import { expectedRefusalHeld, tallySignupBurst } from './tallySignupBurst';
import type { SignupAnswer } from './types';

const OK: SignupAnswer = { ok: true };
const LIMITED: SignupAnswer = { ok: false, code: 'over_request_rate_limit' };
const CAPTCHA: SignupAnswer = { ok: false, code: 'captcha_failed' };

describe('tallySignupBurst', () => {
  it('counts the accepted sign-ups, the refusals by code and the first refusal', () => {
    const tally = tallySignupBurst([OK, OK, LIMITED, LIMITED, CAPTCHA], 2);

    expect(tally).toEqual({
      attempted: 5,
      accepted: 2,
      refusedByCode: { over_request_rate_limit: 2, captcha_failed: 1 },
      firstRefusalAt: 3,
      accountsCreated: 2,
    });
  });

  it('has no first refusal when every sign-up passed', () => {
    expect(tallySignupBurst([OK, OK], 2)).toMatchObject({
      refusedByCode: {},
      firstRefusalAt: null,
    });
  });
});

describe('expectedRefusalHeld', () => {
  it('holds when every attempt from the first refusal on was refused and no account came after it', () => {
    expect(expectedRefusalHeld(tallySignupBurst([CAPTCHA, CAPTCHA, CAPTCHA], 0))).toBe(true);
    expect(expectedRefusalHeld(tallySignupBurst([OK, LIMITED, LIMITED], 1))).toBe(true);
  });

  it('fails when nothing was refused', () => {
    expect(expectedRefusalHeld(tallySignupBurst([OK, OK, OK], 3))).toBe(false);
  });

  it('fails when a sign-up passed after the first refusal', () => {
    expect(expectedRefusalHeld(tallySignupBurst([OK, LIMITED, OK], 2))).toBe(false);
  });

  it('fails when more accounts exist than were accepted before the first refusal', () => {
    expect(expectedRefusalHeld(tallySignupBurst([CAPTCHA, CAPTCHA], 1))).toBe(false);
  });
});
