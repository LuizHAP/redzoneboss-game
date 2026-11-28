import 'server-only';

import { cookies, headers } from 'next/headers';

import { ACCOUNT_ORIGIN_COOKIE, decodeAccountOrigin } from '@/lib/campaign/accountOriginCookie';
import { ACCOUNT_ORIGIN_ENABLED } from '@/lib/campaign/accountOriginSwitch';
import type { AccountOrigin } from '@/lib/campaign/types';

export async function readRequestAccountOrigin(): Promise<AccountOrigin | null> {
  if (!ACCOUNT_ORIGIN_ENABLED) return null;
  if ((await headers()).get('sec-gpc') === '1') return null;
  return decodeAccountOrigin((await cookies()).get(ACCOUNT_ORIGIN_COOKIE)?.value);
}
