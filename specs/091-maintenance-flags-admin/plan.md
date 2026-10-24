# Implementation Plan: The Closed Game Shows a Maintenance Page, and the Owner Runs Flags From /admin

**Branch**: `lpansarini/red-91-jogo-em-manutencao-feature-flags-no-admin-e-botao-de-admin` |
**Date**: 2026-10-24 | **Spec**: [spec.md](./spec.md)

## Summary

The game's session check (`verifyPlayer`) also reads the admin list, so an admin plays while the
game is closed and the header can show an Admin link. The closed game answers with a new
`/maintenance` page: the proxy rewrites to it with 503 when there is no session, and `requirePlayer`
and the game's entry redirect a signed-in account that may not play. `/admin/flags` lists
`feature_flags` and switches them through an admin action. Change Team leaves the HQ, roster and
profile; locally it stays in the development tools, and the server refuses it in production.

## Technical Context

TypeScript 5.9, Next.js 16.1 (App Router, `cacheComponents`), React 19.2, Drizzle ORM, zod 4,
Tailwind 3. No schema change and no migration. Tests: Vitest projects `server` (PGlite), `game`
(jsdom), `site`.

## Decisions

- **D1. Where the maintenance page lives**: `app/maintenance/page.tsx`, outside `/play`, so the
  proxy never gates it and the game shell (auth, career bar) never wraps it. It follows the design's
  "Jogo em manutenção" artboard with the site's tokens. It reads the session and the flag and sends
  anyone who may play to `/play`.
- **D2. Status**: the proxy's rewrite answers 503 (temporarily unavailable), which also keeps
  crawlers from indexing the page. A signed-in account arrives by a redirect from a streamed page,
  so that answer is a 200, the same split RED-83 and RED-90 have for their not-found pages.
- **D3. Admin in the session**: one more left join in `verifyPlayer`'s single query
  (`admins.user_id = users.id`), so a snap keeps its query count. `VerifiedPlayer.admin: boolean`.
  `mayPlay` and `playerAction` let `invited || admin` through a closed game.
- **D4. Flag change**: `setFeatureFlag({ key, enabled })` through `adminAction`; it updates only an
  existing row (unknown key → `not_allowed`), sets `updated_at = now()::text`, then
  `forgetGameAvailability()` so this server answers at once. `updated_at` is text, so the list reads
  it as `updated_at::timestamptz` to format it.
- **D5. Change Team**: removed from the roster and profile screens; `HqDevTools` renders nothing in
  production; `leaveTeam` refuses outside development like the season tools; the franchise page
  ignores `?change=true` in production. `chooseTeam` already refuses a second active career.
- **D6. Shared sign-out button**: the admin's `SignOutButton` moves to `components/signOutButton/`
  with a `className` prop, so the maintenance page and the sidebar share it.

## Constitution Check

| Principle                                | Check                                                                | Status |
| ---------------------------------------- | -------------------------------------------------------------------- | ------ |
| I. Spec-driven                           | Spec from RED-91 with the issue verbatim; files map to FRs.          | Pass   |
| II. Tested rules                         | Each FR has a test shown to fail with its change reverted.           | Pass   |
| III. Code organization                   | camelCase, no index files, types in `types.ts`, size limits.         | Pass   |
| IV. Server-authoritative simulation      | Not touched; the snap path only gains a join.                        | Pass   |
| V. Isolated environments, versioned data | No schema change; flags change only through the admin action or SQL. | Pass   |

## Source Code

```text
packages/website/
├── proxy.ts                                   # closed game → /maintenance, 503
├── app/maintenance/page.tsx                   # new
├── app/admin/flags/page.tsx                   # new
├── components/signOutButton/signOutButton.tsx # moved from admin
├── admin/
│   ├── components/adminSidebar/adminSidebar.tsx        # Feature flags item
│   ├── lib/flagLabels.ts                               # names, descriptions, confirmation text
│   ├── screens/flagsScreen/                            # list + switch row
│   └── server/{data/listFeatureFlags.ts, actions/setFeatureFlag.ts}
├── game/
│   ├── navigation/gamePaths.ts                         # maintenance path
│   ├── screens/maintenanceScreen/                      # the page's body
│   ├── server/session/{verifyPlayer,mayPlay,requirePlayer,types}.ts
│   ├── server/actions/{playerAction.ts, me/leaveTeam.ts}
│   ├── components/gameShell/… gameHeader                # Admin link
│   └── screens/{rosterScreen,profileScreen}, components/hq/…/hqDevTools
└── app/play/{page.tsx, franchise/page.tsx}
```
