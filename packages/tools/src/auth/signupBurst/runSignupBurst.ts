#!/usr/bin/env tsx
/**
 * Signs up many accounts in a row against the local Supabase and reports what it refused.
 *
 * Usage: yarn auth:signup-burst [--count 40] [--expect-refusal] [--keep]
 */
import { createClient } from '@supabase/supabase-js';
import { sql } from 'drizzle-orm';

import { assertBurstIsLocal } from './assertBurstIsLocal';
import { expectedRefusalHeld, tallySignupBurst } from './tallySignupBurst';
import type { SignupAnswer, SignupBurstOptions } from './types';

import { loadEnvironment } from '@/config/loadEnvironment';
import { closeDatabase, initDatabase } from '@/db/connection';

const PASSWORD = 'Burst-test-password-2026';
const NO_LIMIT_NOTE =
  'The local auth server applies per-IP limits only behind a rate-limit header, which the CLI does not set (specs/131-open-signup-hardening/research.md R2).';

function readOptions(args: string[]): SignupBurstOptions {
  const at = args.indexOf('--count');
  const count = at === -1 ? 40 : Number(args[at + 1]);
  if (!Number.isInteger(count) || count < 1)
    throw new Error('--count takes a whole number above 0.');
  return { count, expectRefusal: args.includes('--expect-refusal'), keep: args.includes('--keep') };
}

function requireSetting(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '')
    throw new Error(`Set ${name} in .env.development.local.`);
  return value;
}

async function run(): Promise<boolean> {
  loadEnvironment();
  assertBurstIsLocal();
  const options = readOptions(process.argv.slice(2));
  const url = requireSetting('SUPABASE_URL');
  const session = { auth: { autoRefreshToken: false, persistSession: false } };
  const anon = createClient(url, requireSetting('SUPABASE_ANON_KEY'), session);
  const prefix = `burst-${Date.now().toString(36)}-`;

  const answers: SignupAnswer[] = [];
  for (let n = 1; n <= options.count; n++) {
    const { error } = await anon.auth.signUp({
      email: `${prefix}${n}@example.test`,
      password: PASSWORD,
    });
    answers.push(error === null ? { ok: true } : { ok: false, code: error.code ?? 'unknown' });
  }

  const db = initDatabase();
  const result = (await db.execute(
    sql`select id from auth.users where email like ${`${prefix}%`}`
  )) as unknown as { id: string }[];
  const ids = result.map((row) => row.id);
  const tally = tallySignupBurst(answers, ids.length);

  console.log(JSON.stringify(tally, null, 2));
  if (tally.firstRefusalAt === null) {
    console.log(`Every sign-up was accepted. ${NO_LIMIT_NOTE}`);
  } else {
    console.log(`Refused from attempt ${tally.firstRefusalAt} on; ${ids.length} accounts created.`);
  }

  if (!options.keep && ids.length > 0) {
    const admin = createClient(url, requireSetting('SUPABASE_SERVICE_ROLE_KEY'), session);
    for (const id of ids) {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error !== null) throw new Error(`Could not remove ${id}: ${error.message}`);
    }
    console.log(`Removed the ${ids.length} accounts this run created.`);
  }

  return !options.expectRefusal || expectedRefusalHeld(tally);
}

try {
  if (!(await run())) {
    console.error('Expected the burst to be refused, and it was not.');
    process.exitCode = 1;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
