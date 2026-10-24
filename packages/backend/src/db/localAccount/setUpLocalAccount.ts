#!/usr/bin/env tsx
/**
 * Creates the developer's account in the local Supabase, from LOCAL_ACCOUNT_EMAIL and
 * LOCAL_ACCOUNT_PASSWORD in .env.development.local. `yarn db:reset` runs it after the migrations.
 *
 * Usage: yarn workspace @endzone/backend run db:local-account
 */
import { createClient } from '@supabase/supabase-js';

import { createLocalAccount } from './createLocalAccount';

import { assertLocalServices } from '@/config/assertLocalServices';
import { loadEnvironment } from '@/config/loadEnvironment';

loadEnvironment();
assertLocalServices();

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, LOCAL_ACCOUNT_EMAIL } = process.env;
if (SUPABASE_URL === undefined || SUPABASE_SERVICE_ROLE_KEY === undefined) {
  throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.development.local.');
}

const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const messages = {
  created: `Local account ready: ${LOCAL_ACCOUNT_EMAIL}`,
  exists: `Local account already there: ${LOCAL_ACCOUNT_EMAIL}`,
  skipped:
    'No local account: set LOCAL_ACCOUNT_EMAIL and LOCAL_ACCOUNT_PASSWORD in .env.development.local to have the reset create one.',
};

// The service role skips the table's row security, which lets no API client in.
const admin = {
  invite: async (email: string) =>
    client.from('game_invites').upsert({ email }, { onConflict: 'email', ignoreDuplicates: true }),
  createUser: client.auth.admin.createUser.bind(client.auth.admin),
  makeAdmin: async (email: string) => {
    const { data, error } = await client.from('users').select('id').eq('email', email).single();
    if (error !== null) return { error };
    return client
      .from('admins')
      .upsert({ user_id: data.id }, { onConflict: 'user_id', ignoreDuplicates: true });
  },
};

console.log(messages[await createLocalAccount(admin, process.env)]);
