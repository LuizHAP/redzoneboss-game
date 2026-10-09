# Quickstart: Validating the Website in This Repository

## 1. Gates (SC-003)

```bash
yarn install --immutable
yarn lint && yarn prettier --check . && yarn typecheck && yarn test && yarn build
(cd packages/frontend && npx tsc --noEmit -p .)
```

Judge each by its exit code. `eslint-legacy-debt.json` gains no entry.

## 2. The guard (SC-002)

```bash
NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co yarn dev:website   # refuses to start
```

## 3. The site and a local signup (SC-001, SC-002)

With the local values in `.env.development.local`, start the site on a free port, open it, and
sign up with a test email:

```bash
cd packages/website && npx next dev -p 3100
```

**Expected**: the home page matches redzoneboss.com in both languages; the signup shows the
confirmation; the row is in the local `public.newsletter_signups`; a repeated email gets the same
answer as on the published site. Stop the server and delete the test row afterwards.

## 4. Vercel (SC-004, user)

After the merge: add `endzone-simulator` to the Vercel GitHub App on `endzone-manager`; in the
Vercel project, Settings → Git, connect this repository; Root Directory `packages/website`;
Node.js 24.x; `ENABLE_EXPERIMENTAL_COREPACK=1`; redeploy main. Visit redzoneboss.com and sign up.
If it fails, Instant Rollback. Then archive `endzone-manager/website`.
