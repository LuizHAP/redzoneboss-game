import 'server-only';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import { isOAuthProvider } from '@game/lib/oauth/oauthProviders';

import type { SignInMethod } from '@/lib/analytics/eventProperties';
import type { AccountOrigin } from '@/lib/campaign/types';

interface ProviderRow {
  provider: string | null;
}

/**
 * Marks the account as counted and answers how it signed up, only for the call that marked it, so
 * however many requests see a new account at once, it is counted once.
 */
export async function countNewAccount(
  db: Database,
  authUserId: string,
  origin: AccountOrigin | null
): Promise<SignInMethod | null> {
  const result = await db.execute(sql`
    update public.users as account
    set signup_counted_at = now(),
      signup_utm_source = ${origin?.utmSource ?? null},
      signup_utm_medium = ${origin?.utmMedium ?? null},
      signup_utm_campaign = ${origin?.utmCampaign ?? null},
      signup_referrer_domain = ${origin?.referrerDomain ?? null}
    from auth.users as auth_user
    where account.id = ${authUserId}
      and auth_user.id = account.id
      and account.signup_counted_at is null
    returning auth_user.raw_app_meta_data->>'provider' as provider`);
  const [row] =
    (result as unknown as { rows?: ProviderRow[] }).rows ?? (result as unknown as ProviderRow[]);
  if (row === undefined) return null;
  return isOAuthProvider(row.provider) ? row.provider : 'email';
}
