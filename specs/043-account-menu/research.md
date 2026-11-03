# Research: RED-43

## D1. The username

The Supabase session user has no username; it lives on `users.username`. `verifyPlayer` already
reads the users row in one query, so it adds `username` to `VerifiedPlayer`, and `PlayerGameShell`
passes it to the header. No extra query.

## D2. The menu

The site has `components/ui/dropdownMenu/dropdownMenu.tsx` (Radix). The header uses it: trigger with
user icon, username (truncated) and a chevron; items Profile (a link) and Sign Out. Radix gives the
keyboard, Escape and outside-click behaviour (FR-004).

## D3. Analytics

`trackEvent('feature_used', { feature })` as the theme switch does, with three new names in
`featureCatalog.ts`. `catalogCoverage.test.ts` tells what each needs.

## D4. Tabs and palette

Both decisions are in the spec's Decisions section: nothing to build.
