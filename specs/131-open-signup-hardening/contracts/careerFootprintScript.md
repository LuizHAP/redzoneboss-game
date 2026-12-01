# Contract: `yarn db:career-footprint`

Root alias of `yarn workspace @endzone/tools run db:career-footprint`
(`packages/tools/src/db/careerFootprint/measureCareerFootprint.ts`).

## Behaviour

1. Builds an in-memory PGlite database from `supabase/migrations` (`initTestDatabase`, as the tests);
   never touches the local stack.
2. Reads, for every table in `public`, `count(*)` and `pg_total_relation_size` (heap, TOAST and
   indexes) after `VACUUM`.
3. Creates 20 accounts (insert into `auth.users`; the trigger creates `public.users`) and reads again:
   the account deltas.
4. Starts one career per account (`startCareer`, the same function a pick runs) and reads again: the
   career deltas.
5. Prints a Markdown table per part: table, rows per account or career, bytes per account or career;
   the totals; and MB per 1,000 accounts and per 1,000 careers.

`careerFootprint.ts` holds the delta and per-1,000 arithmetic as pure functions, tested with fixed
inputs (`careerFootprint.test.ts`). The run's output goes into `abuseCost.md`, with the date, the
migration count and the price used for the cost lines.

## Not measured here

`auth.users` and `auth.identities` are stubs on PGlite; their size is read once, read-only, on the
local stack (`quickstart.md` step 2.3) with `pg_column_size`.
