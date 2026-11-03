# Implementation Plan: PostHog error tracking for the site and the game

**Branch**: `lpansarini/red-101-error-tracking-do-posthog-no-site-e-no-jogo` | **Date**: 2026-11-03 |
**Spec**: [spec.md](./spec.md)

## Summary

Turn on `posthog-js`'s exception autocapture where the site already initialises it, report every
failed server request through Next's `onRequestError` with `posthog-node`, widen the guard test to
exception capture, and upload the browser source maps from the production build with
`@posthog/nextjs-config` when a personal API key is present.

## Technical Context

- Next 16.1 App Router, Turbopack builds, React 19; `posthog-js` 1.320.0, `posthog-node` 5.55.1.
- No `error.tsx`/`global-error.tsx` exist. Next's built-in boundaries hand render errors to
  `onUncaughtError` → `window.reportError`, which fires the window `error` event autocapture listens
  to (`next/dist/client/react-client-callbacks/error-boundary-callbacks.js`), so FR-002 needs no new
  screen.
- The site deploys by uploading a `git archive` to Vercel (`scripts/deployWebsite.sh`), so the build
  has no git metadata; the release version comes from the deploy as a build variable.

## Decisions

- **D1 · Autocapture in code**: `capture_exceptions: true` in the provider's `posthog.init`, so
  the project's remote toggle does not matter. The provider already wraps the site and `/play`.
- **D2 · Server sender**: `game/server/analytics/captureServerException.ts`, next to
  `captureServerEvent`. It builds its own client per call (serverless may freeze after answering)
  and sends inside `waitUntil` (`@vercel/functions`, already a dependency) so `onRequestError`
  returns at once. Locally `waitUntil` has no request context and the promise just runs.
- **D3 · Who failed**: the distinct id comes from the `ph_<key>_posthog` cookie, the same one the
  browser SDK writes; it is the account id once `identifyPlayer` ran. Unreadable cookie → no person.
  Parsing lives in `postHogCookieDistinctId.ts`.
- **D4 · Shared client options**: `postHogServerClient.ts` creates the client with the host
  fallback both senders use, so the two never drift.
- **D5 · Plugin version**: `@posthog/nextjs-config` 1.11.1. From 1.11.2 it requires
  `posthog-js >= 1.438.5` for the experimental `event` release mode; 1.11.1 works with the installed
  SDK, which already reads the CLI's chunk ids (`_posthogChunkIds`). `releaseMode: 'symbol-set'` is
  set explicitly because the plugin defaults to `event`.
- **D6 · Upload only with the key**: `sourcemaps.enabled` follows `POSTHOG_PERSONAL_API_KEY`; with
  it the plugin turns on browser source maps, runs `posthog-cli sourcemap process --delete-after`
  after the compile, and nothing `.map` is published. Without it the config is unchanged.
- **D7 · Release**: name `redzone-boss-website`, version `POSTHOG_RELEASE_VERSION`, which
  `deployWebsite.sh` passes as a build variable with the deployed commit.

## Constitution Check

- I: every hunk maps to an FR below. II: tests for the sender, the cookie parsing, the hook, the
  provider and the guard. III: one responsibility per file, camelCase names. VI: Measurement says
  why `$exception` is not a catalog event. V: no data changes.

## Files

| File                                                                    | FR                             |
| ----------------------------------------------------------------------- | ------------------------------ |
| `components/postHogProvider/postHogProvider.tsx` (+ test)               | FR-001, FR-002, FR-003, FR-007 |
| `game/server/analytics/captureServerException.ts` (+ test)              | FR-004, FR-005, FR-006, FR-007 |
| `game/server/analytics/postHogCookieDistinctId.ts` (+ test)             | FR-005                         |
| `game/server/analytics/postHogServerClient.ts`, `captureServerEvent.ts` | FR-004 (D4)                    |
| `instrumentation.ts` (+ test)                                           | FR-004                         |
| `lib/analytics/noRawCapture.test.ts`                                    | FR-008                         |
| `next.config.ts`, `package.json`, `yarn.lock`                           | FR-009, FR-010                 |
| `lib/campaign/shortLinks.test.ts` (calls the wrapped config)            | FR-009, FR-010                 |
| `scripts/deployWebsite.sh`                                              | FR-009 (D7)                    |
