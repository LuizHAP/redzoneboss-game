# Contract: `yarn auth:signup-burst`

Root alias of `yarn workspace @endzone/tools run auth:signup-burst`
(`packages/tools/src/auth/signupBurst/runSignupBurst.ts`).

## Usage

```
yarn auth:signup-burst [--count 40] [--expect-refusal] [--keep]
```

## Behaviour

1. `loadEnvironment()` then `assertLocalServices()`: refuses unless `SUPABASE_URL` and `DATABASE_URL`
   point to this machine (FR-007).
2. Signs up `--count` accounts in a row (default 40) from this machine with the anon key
   (`SUPABASE_ANON_KEY`): `burst-<run id>-<n>@example.test`, a fixed strong password, no CAPTCHA token.
3. Tallies each answer: accepted, or refused by `error.code` (`over_request_rate_limit`,
   `captcha_failed`, …); records the attempt number of the first refusal.
4. Counts `auth.users` rows whose email starts with `burst-<run id>-` (read through `DATABASE_URL`).
5. Prints the tally (`SignupBurstTally`, `data-model.md`) and one line on what it means; when nothing
   was refused it adds: "The local auth server applies per-IP limits only behind a rate-limit header,
   which the CLI does not set (specs/131-open-signup-hardening/research.md R2)."
6. Unless `--keep`, deletes the accounts this run created, by id, with the service-role admin API on
   the local stack (its own fixtures only).
7. Exit code: `0`; `1` with `--expect-refusal` when nothing was refused or any account was created after
   the first refusal.

## Expected results on the local stack

| Local setting                            | Result                                                       |
| ---------------------------------------- | ------------------------------------------------------------ |
| as committed                             | 40 accepted, 0 refused, 40 accounts (then removed)           |
| `[auth.captcha]` on with the test secret | 0 accepted, 40 refused `captcha_failed`, 0 accounts (SC-001) |
