# Implementation Plan: Admin Restarts Their Career From Zero, Also on the Live Site

**Branch**: `lpansarini/red-134-admin-recomecar-a-carreira-do-zero-tambem` | **Date**: 2026-11-26 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/134-admin-career-restart/spec.md`

## Summary

An admin gets three career tools on the Central, on the live site and locally: **Restart from zero**,
**Change Team** and **Reset Season**. All three delete the admin's careers for good (the active one
and the ended ones, every row they own, in one transaction) and leave nothing out of step, as a new
account. Restart and Change Team then send the admin to team selection; Reset Season starts a new
career with the team the admin had, through `startCareer`. Each asks the admin to type their own
username. Start season and Generate playoffs stay development-only.

Technical approach (details in `research.md`):

- A league function `deleteCareers(db, userId)` deletes the 25 career-owned tables child-first inside
  one `db.transaction`, locking the user's career rows; `restartCareerWithTeam` composes it with
  `startCareer` in one transaction.
- Three Server Actions with no input, built on `playerAction`: `restartCareer`, `leaveTeam` (Change
  Team, now deleting) and `resetSeason` (now delete and start again). Admin only, any environment,
  refusing a non-admin, a visitor, a career in fast-forward and an admin with no career. They send one
  event, `admin_career_restarted`, with a `tool` property, after the commit.
- `HqDevTools` becomes `HqAdminTools`, visible to every admin in every environment, with the board's
  three cards and one `TypedConfirmDialog` for the three tools. The provider in `GameShell` also
  carries the username.
- After Restart the admin lands on `/play/franchise?restarted=true`, which shows the board's
  confirmation line to an admin only.

One migration, indexes only (no table or column changes; `research.md` R11). Open question for the owner, not a blocker: Change Team and Restart now behave the same
(`research.md` R5).

## Technical Context

**Language/Version**: TypeScript 5, React 19, Next.js App Router (Server Actions), Node 22

**Primary Dependencies**: Drizzle ORM, Radix UI `Dialog` (the game's `ui/dialog`), Tailwind CSS, Zod, Vitest, Testing Library

**Storage**: Supabase Postgres; the tests run on PGlite built from `supabase/migrations`; no table or column change, nine foreign-key indexes (R11)

**Testing**: Vitest in `@endzone/league` (the delete, with row counts per table) and `@endzone/website` (the actions on the PGlite database, the panel and dialog with Testing Library, the franchise page); the check in the Orca browser. No Playwright test added

**Target Platform**: the game in the browser (`/play`), production and local

**Project Type**: web application in a Yarn monorepo (`packages/league`, `packages/website`, `packages/database`)

**Performance Goals**: a restart of a career with a full season of games under 10 seconds (SC-002); to be measured in the check on a played career

**Constraints**: one transaction; the action takes no input and reads the account from the session only; the delete may never reach the shared league, another account's career or the account; files within the style guide's limits (components 200 lines, services 150); no comment that narrates the change

**Scale/Scope**: one account at a time (the owner's); a career owns up to roughly 272 games and tens of thousands of plays

### Validation limits (core-api rule of the owner's flow)

This repository has no FormRequest. The feature writes no user-entered field: the only typed text is
the admin's own username, compared with the one in the session, and it is never sent to the server.
Nothing to validate on the server beyond the session.

### Readiness check

- **Contract status**: as shipped. `startCareer`, `endCareer`, the actions and the franchise page are
  on `main`. No back-end half is pending.
- **Design source**: the canvas "Redzone Boss Admin", version 70, page "Carreira" (boards listed in
  the spec), approved by the owner on 2026-11-26. Deviations: username instead of `RESTART`; no
  "Local only" tag on the three tools and new hints for Change Team and Reset Season; one dialog for
  the three tools (the boards draw Restart's only).
- **States**: panel (admin, not admin), dialog (empty, partly typed, ready, busy, failure), team
  selection after a restart (with the line), a Central after Reset Season (the page renders again).
  Loading and no-permission: the panel renders nothing for a non-admin and only after the Central has
  loaded (as `HqDevTools` today).
- **Copy**: English only (FR-018; the game has no Norwegian). Every string is in
  `contracts/adminToolsUi.md` and `contracts/franchiseRestartedUrl.md`.
- **Gaps**: see the questions in `research.md` R5 (Change Team equals Restart) and the risks in
  `quickstart.md`; none blocks the build.

## Constitution Check

_Checked before research and again after the design._

| Principle                                   | Check                                                                                                                                                                                                                                                                                  |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I. Spec-driven from Linear                  | PASS. Spec carries the issue verbatim; every file below maps to an FR (`tasks.md` names it). The branch is Linear's. No refactors: the old league `resetSeason`, `chooseCareerTeam`, `clearFranchise` and the change page stay untouched                                               |
| II. Tested rules (non-negotiable)           | PASS. Tests come first in each story; row counts per table on PGlite; a revert check per behaviour (`quickstart.md` section 2); `yarn test` of league and website before the PR. No statistical output involved                                                                        |
| III. Code organization                      | PASS. camelCase folders and files named for what they do, no `index` or barrels, types in `types.ts`, sub-components in `components/`, services under 150 lines (the delete is split into step files), components under 200. The one `app/**` file touched is the franchise `page.tsx` |
| IV. Server-authoritative, deterministic     | PASS. The server deletes and starts the career; the client sends no input and renders the result. No simulation or RNG touched                                                                                                                                                         |
| V. Isolated environments and versioned data | PASS. Manual tests only against the local Supabase; one index-only migration (rows deleted, no table changed; R11). The delete function refuses nothing environment-specific: the real project is reached only by the owner's own use of the live site                                 |
| VI. Measured features                       | PASS. One server event, `admin_career_restarted`, in `eventProperties.ts` and `eventCatalog.ts`, `offDashboard` with the fast-forward's reason; sent only through `captureServerEvent`; no feature, no chart, so no `/sync-dashboards`                                                 |

Quality gates: `yarn test` (league and website at least), `yarn typecheck`, `yarn lint`,
`yarn prettier --check .`, the browser check at 1440 and 390 px.

Re-check after design: no new violation. The one judgement call, deleting instead of archiving for
Change Team, is a behaviour change the owner asked for in words (FR-020), not a deviation from a
principle.

## Project Structure

### Documentation (this feature)

```text
specs/134-admin-career-restart/
├── spec.md
├── plan.md              # This file
├── research.md          # Table list verified against migrations, blockers, ranking, Change Team, Reset Season
├── data-model.md        # Rows deleted per table, types added
├── quickstart.md        # Commands, revert check, Orca browser steps
├── checklists/requirements.md
├── contracts/
│   ├── careerActions.md
│   ├── franchiseRestartedUrl.md
│   ├── adminCareerRestartedEvent.md
│   └── adminToolsUi.md
└── tasks.md
```

### Source Code (repository root)

Every path exists or is marked (new).

```text
packages/league/src/
├── services/career/
│   ├── deleteCareers.ts                     (new: orchestrates the steps, one transaction)
│   ├── deleteCareers.test.ts                (new)
│   ├── careerDeletion/                      (new folder: the ordered steps, each under 150 lines)
│   │   ├── readCareerScope.ts               (new: career ids, season ids, active career position)
│   │   ├── deleteLiveAndPlayRows.ts         (new: steps 1, 2)
│   │   ├── deleteSeasonRows.ts              (new: step 8 (stats, news))
│   │   ├── deleteGames.ts                   (new: step 9)
│   │   ├── deleteJobAndPressRows.ts         (new: steps 3, 4, 5)
│   │   ├── deleteTradeAndDraftRows.ts       (new: steps 6, 7, 8 (offseason changes))
│   │   ├── deletePlayerRows.ts              (new: steps 10, 11)
│   │   └── types.ts                         (new: the scope type)
│   ├── restartCareerWithTeam.ts             (new)
│   ├── restartCareerWithTeam.test.ts        (new)
│   └── types.ts                             (existing: adds DeletedCareers)
└── testing/
    ├── careerWithEverythingForTest.ts       (new: a row in each career-owned table, plus an ended career)
    └── countRowsForTest.ts                  (new: row count of every public table)

packages/website/
├── app/play/franchise/page.tsx              (existing: reads `restarted`)
├── app/play/franchise/page.test.tsx         (existing: new cases)
├── lib/analytics/eventCatalog.ts            (existing: one entry)
├── lib/analytics/eventProperties.ts         (existing: one entry)
└── game/
    ├── navigation/gamePaths.ts              (existing: franchiseRestarted)
    ├── lib/developmentToolsProvider.tsx     (existing: username, useAdminTools)
    ├── components/gameShell/gameShell.tsx   (existing: passes username)
    ├── components/hq/hqPage/hqPage.tsx      (existing: renders HqAdminTools)
    ├── components/hq/hqPage/components/hqDevTools/   (existing: deleted, with its resetSeason.ts)
    ├── components/hq/hqPage/components/hqAdminTools/
    │   ├── hqAdminTools.tsx                 (new)
    │   ├── hqAdminTools.test.tsx            (new)
    │   ├── adminTools.ts                    (new: the three tools and their copy)
    │   ├── types.ts                         (new)
    │   ├── hooks/useAdminTool.ts            (new)
    │   └── components/
    │       ├── adminToolCard/adminToolCard.tsx           (new)
    │       └── typedConfirmDialog/{typedConfirmDialog.tsx, types.ts, typedConfirmDialog.test.tsx}   (new)
    ├── screens/franchiseScreen/franchiseScreen.tsx       (existing: careerDeleted line)
    ├── screens/franchiseScreen/franchiseScreen.test.tsx  (existing: new cases)
    ├── screens/dashboardScreen/dashboardScreenStates.test.tsx   (existing: the development-tools block is rewritten)
    ├── server/actions/me/deleteOwnCareers.ts             (new: the shared helper)
    ├── server/actions/me/restartCareer.ts + .test.ts     (new)
    ├── server/actions/me/leaveTeam.ts + .test.ts         (existing: now deletes)
    ├── server/actions/me/chooseTeam.test.ts              (existing: uses leaveTeam as a setup step, still valid)
    ├── server/actions/season/resetSeason.ts              (existing: delete and start again)
    ├── server/actions/season/developmentSeasonTools.test.ts   (existing: the reset cases move to resetSeason.test.ts)
    └── server/actions/season/resetSeason.test.ts         (new)
```

**Structure Decision**: web application in the existing monorepo. The delete lives in the league
package next to `endCareer.ts` and `startCareer.ts` (FR-010); the website holds the thin actions,
the panel and the page. The only addition outside them is the index-only migration (`packages/database` schema and `supabase/migrations`, R11).

## Complexity Tracking

No constitution violation to justify. Two points the reviewer should know are choices, not
violations:

| Choice                                                      | Why                                                                                                      | Simpler alternative rejected because           |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `deleteCareers` split into five step files and a scope type | the style guide caps a service at 150 lines; 25 tables do not fit in one file                            | one long file breaks the limit                 |
| A drift test that reads `pg_constraint`                     | the spec asks that no career-scoped table added by a later migration is missed (the table list verified) | a hand-kept list alone would go stale silently |
