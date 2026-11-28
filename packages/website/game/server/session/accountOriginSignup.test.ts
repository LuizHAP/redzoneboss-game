import { users } from '@endzone/database/schema/users';
import type { Database } from '@endzone/database/types';
import { eq, sql } from 'drizzle-orm';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { verifyPlayer } from './verifyPlayer';

import { countNewAccount } from '@game/server/analytics/countNewAccount';
import { openServerTestDatabase } from '@game/server/testing/serverTestDatabase';
import { signUpForTest } from '@game/server/testing/signUpForTest';
import { serverEventsForTest } from '@game/server/testing/testAnalytics';
import { signInForTest } from '@game/server/testing/testSession';

const origin = vi.hoisted(() => ({ on: true }));
vi.mock('@/lib/campaign/accountOriginSwitch', () => ({
  get ACCOUNT_ORIGIN_ENABLED() {
    return origin.on;
  },
}));

const request = vi.hoisted(() => ({
  origin: undefined as object | undefined,
  gpc: null as string | null,
  cookieRead: vi.fn(),
}));
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => {
      if (name !== 'rzb_origin') return undefined;
      request.cookieRead();
      return request.origin === undefined
        ? undefined
        : { name, value: JSON.stringify(request.origin) };
    },
  }),
  headers: async () => ({ get: (name: string) => (name === 'sec-gpc' ? request.gpc : null) }),
}));

const PLAYER = '7a1c2b3a-0000-4000-8000-0000000000a1';
const X = { utmSource: 'x', utmMedium: 'social', utmCampaign: 'perfil', referrerDomain: null };
const NO_ORIGIN = {
  signupUtmSource: null,
  signupUtmMedium: null,
  signupUtmCampaign: null,
  signupReferrerDomain: null,
};

describe('a new account keeps where its owner first came from', () => {
  let db: Database;

  const storedOrigin = async (id: string) =>
    (
      await db
        .select({
          signupUtmSource: users.signupUtmSource,
          signupUtmMedium: users.signupUtmMedium,
          signupUtmCampaign: users.signupUtmCampaign,
          signupReferrerDomain: users.signupReferrerDomain,
        })
        .from(users)
        .where(eq(users.id, id))
    )[0];
  const sentOrigins = () => serverEventsForTest('account_created').map((sent) => sent.properties);

  beforeEach(async () => {
    db = await openServerTestDatabase();
    origin.on = true;
    request.origin = X;
    request.gpc = null;
  });

  it('stores and sends the first visit with the account, once', async () => {
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);

    await verifyPlayer();
    request.origin = { ...X, utmSource: 'instagram' };
    await verifyPlayer();

    expect(await storedOrigin(PLAYER)).toEqual({
      signupUtmSource: 'x',
      signupUtmMedium: 'social',
      signupUtmCampaign: 'perfil',
      signupReferrerDomain: null,
    });
    expect(sentOrigins()).toEqual([
      {
        method: 'email',
        utm_source: 'x',
        utm_medium: 'social',
        utm_campaign: 'perfil',
        referrer_domain: null,
      },
    ]);
  });

  it('keeps the origin of the request that counted the account, when two saw it new at once', async () => {
    await signUpForTest(db, PLAYER);

    expect(await countNewAccount(db, PLAYER, X)).toBe('email');
    expect(await countNewAccount(db, PLAYER, { ...X, utmSource: 'instagram' })).toBeNull();

    expect(await storedOrigin(PLAYER)).toMatchObject({ signupUtmSource: 'x' });
  });

  it("stores the referring site's domain", async () => {
    request.origin = {
      utmSource: null,
      utmMedium: null,
      utmCampaign: null,
      referrerDomain: 't.co',
    };
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);

    await verifyPlayer();

    expect(await storedOrigin(PLAYER)).toEqual({ ...NO_ORIGIN, signupReferrerDomain: 't.co' });
    expect(sentOrigins()).toEqual([expect.objectContaining({ referrer_domain: 't.co' })]);
  });

  it("stores the origin of an account a sign-in provider made, and a partner's ref", async () => {
    request.origin = { ...X, utmSource: 'quarta-pra-uma' };
    await db.execute(
      sql`insert into auth.users (id, email, raw_app_meta_data)
          values (${PLAYER}, 'coach@gmail.test', ${JSON.stringify({ provider: 'google' })}::jsonb)`
    );
    signInForTest(PLAYER);

    await verifyPlayer();

    expect(await storedOrigin(PLAYER)).toMatchObject({ signupUtmSource: 'quarta-pra-uma' });
    expect(sentOrigins()).toEqual([
      expect.objectContaining({ method: 'google', utm_source: 'quarta-pra-uma' }),
    ]);
  });

  it('stores and sends nothing, and never reads the cookie, while the switch is off', async () => {
    origin.on = false;
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);

    await verifyPlayer();

    expect(await storedOrigin(PLAYER)).toEqual(NO_ORIGIN);
    expect(sentOrigins()).toEqual([
      {
        method: 'email',
        utm_source: null,
        utm_medium: null,
        utm_campaign: null,
        referrer_domain: null,
      },
    ]);
    expect(request.cookieRead).not.toHaveBeenCalled();
  });

  it('stores and sends nothing when the browser asks not to be tracked', async () => {
    request.gpc = '1';
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);

    await verifyPlayer();

    expect(await storedOrigin(PLAYER)).toEqual(NO_ORIGIN);
    expect(sentOrigins()).toEqual([
      {
        method: 'email',
        utm_source: null,
        utm_medium: null,
        utm_campaign: null,
        referrer_domain: null,
      },
    ]);
  });

  it('never sends an email in the event', async () => {
    request.origin = { ...X, utmCampaign: 'me@example.com' };
    await signUpForTest(db, PLAYER);
    signInForTest(PLAYER);

    await verifyPlayer();

    expect(JSON.stringify(sentOrigins())).not.toContain('@');
  });
});
