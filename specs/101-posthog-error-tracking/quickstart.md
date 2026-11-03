# Quickstart: PostHog error tracking

Nothing is sent from a developer machine: the local stack has no `NEXT_PUBLIC_POSTHOG_KEY`. The
checks below run on production after the deploy.

## Owner setup (once, for source maps)

1. PostHog (project 289673) → Settings → Personal API keys → new key with the scopes
   **Error tracking: write** and **Project: read**, limited to project 289673.
2. Vercel → the redzoneboss.com project → Settings → Environment Variables → add
   `POSTHOG_PERSONAL_API_KEY` for **Production**, marked sensitive.
3. Until then the deploy works as before: exceptions arrive, with minified stacks.

## After `yarn deploy:website`

1. **Browser (US1)**: on redzoneboss.com, signed in, open the browser console and run
   `setTimeout(() => { throw new Error('RED-101 browser check') })`. Within a few minutes PostHog →
   Error Tracking lists it, under the account id.
2. **Server (US2)**: Vercel's runtime logs show any server error; the same error appears in Error
   Tracking with `route_path` and `route_type`. A forced one is not needed: the first real failure
   proves it.
3. **Source maps (US3, with the key)**: the build log shows
   `Processing source maps from compilation hook...` and the CLI's upload; the browser check's stack
   shows `packages/website/...` files. Next always ships the map of its own `nomodule` polyfill,
   with or without this change; no other chunk has one. `curl -sI https://redzoneboss.com/_next/static/chunks/<any chunk>.js.map` answers 404.
