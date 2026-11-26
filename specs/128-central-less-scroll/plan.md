# Implementation Plan: Central With Less Scrolling, Blocks on the Right Tabs

**Branch**: `lpansarini/red-128-central-menos-rolagem-blocos-nas-abas` | **Date**: 2026-11-26 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/128-central-less-scroll/spec.md`

## Summary

The Central (`/play/dashboard`) stops stacking the whole club on one page. It keeps four blocks in a
regular-season week: the compact week card and a new "Your decisions" strip in the left column, the
team card (now with Team OVR and player count) and the division table in the right column. Every
other block leaves for the career-bar tab that already holds its subject (owner decision: the
existing tabs, no sub-tabs inside the Central). News and Job become tabs of the bar (owner
decision). The press conference stays on the Central only while pending, as a row of the strip that
opens in place; the Job page records the answer afterwards (owner decision). Nothing changes on the
server: no table, no migration, no new Server Action, no change to `getHub`'s output.

- **The Central** (`packages/website/game/components/hq/`): `hqContent.tsx` is rebuilt on the boards'
  grid (`1.5fr 1fr` from `lg`, one flex column below with `order-*` on `contents` wrappers, as today).
  The phase blocks (`OffseasonSummary`, `SeasonHonors`, `PlayoffPicture`, `SeasonBracket`) sit in a
  band under the columns, so below `lg` they come after the division table (FR-003) and on a
  desktop they never push the strip off the first screen (research R2, R3).
- **The strip** (`hq/decisionsStrip/`): one pure function, `buildDecisionRows(snapshot)` in
  `game/lib/career/decisionRows/`, turns the snapshot into rows in the fixed order of FR-006; the
  strip renders them. Link rows send `feature_used` through `HqLink`; the press row is a button that
  opens the existing `PressBlock` body in place (R4, R5).
- **The tabs that receive** : Schedule's Regular Season tab gets the team calendar ("Your season",
  moved as it is); Roster gets the team OVR and the top players; Job gets the latest press
  conference; Market's Free agents tab header gets the pool's total; the career bar gets News and
  Job tabs. Data comes from the hub snapshot every career page already reads (`getHub` in each
  `app/play/*/page.tsx`), passed as props the way the Roster page already passes `payroll` (R6, R7).
- **The deletions**: `AroundTheLeague`, `NewsBlock`, `JobBlock`, `TradeProposalsBlock`,
  `RenewalsBlock`, `DraftBlock`, `MarketBlock`, `RecentResults` and `RosterPulse` leave the Central
  with their tests. Their sub-components that other screens import stay where they are (R8).
- **Measurement** (`lib/analytics/`): one new feature (`central.roster_cut`), four removed
  (`central.news`, `central.market`, `central.roster_pulse`, `central.team_calendar`), one event
  removed (`news_item_opened`), one chart removed (`news_central_follow`), one added ("Cliques da
  Central por destino"), `JobViewSource` loses `central` (R9).

## Technical Context

**Language/Version**: TypeScript 5 on Node 24; React 19; Next.js 16 App Router; Tailwind 3.

**Primary Dependencies**: none new. Radix tabs through the existing `ui/tabs` and `ui/underlineTabs`
wrappers (the calendar already uses them); `next/link`; `trackEvent` from `@/lib/analytics/trackEvent`.

**Storage**: none. The strip is derived from `HubSnapshot` and stored nowhere (spec, Key Entities).

**Testing**: Vitest 3 + Testing Library, project `game` of `@endzone/website`
(`yarn workspace @endzone/website run test <path>`); the dashboard charts' tests in project `site`.
`renderInDemoLeague` / `withCityOnlyTeams` cover the demo league's rule that no real nickname or
conference name shows. No server test: no server code changes. The browser check (Orca) follows
the artboards.

**Target Platform**: desktop browsers from 1024 px (`lg`), 1440×900 the measured size; phones from
360 px, 390 px the measured size; light and dark theme.

**Project Type**: web application, the game inside the site's Next app (`packages/website/game/`).

**Performance Goals**: no new fetch. The Central reads the same snapshot; the pages that receive a
block read the snapshot they already read. First screen at 1440×900 shows the week card, the strip
and the division table (SC-001).

**Constraints**: components ≤ 200 lines, services/lib files ≤ 150, no `index` files, types in
`types.ts` (`docs/STYLE_GUIDE.md`); no comment narrating the change; the week card's behaviour and
events do not change (FR-004); `catalogCoverage.test.ts` stays green.

**Scale/Scope**: 1 screen rebuilt, 5 screens extended, 9 blocks deleted, 1 strip added, 4 catalog
entries removed, 1 added, 1 chart removed, 1 added.

### Fields, limits and states (readiness check)

- **Validation limits**: the feature writes no field. The press answer keeps `answerPress`'s own
  schema (`questionId` non-empty, `tone` one of four) and its error message "The answer could not be
  sent. Try again." (FR-008). Nothing else is submitted.
- **Contract status**: no contract; the data is the as-shipped `HubSnapshot` (`packages/shared/src/types/hub.ts`).
  `contracts/` here describes the components' props and the addresses.
- **Design source**: the canvas "Redzone Boss Admin" (version 68), page "Carreira", approved by the
  owner as they are on 2026-11-26: `CentralProposal`, `CentralProposalPhone`, `CentralTodo`,
  `CentralGameCard`, `CentralTeamCard`, `CentralDivision`, `CentralCalendar` and `ScheduleReceiving`.
  `CentralAlt` (sub-tabs) is rejected. Sample data on the boards (Vikings, the roster pulse names,
  "Marcus Bell", "Falcons and Saints", pick 1.14) is invented; the build uses the snapshot.
- **States**: loading (`HqSkeleton`, rebuilt), error (`HqError`, unchanged), no season (`HqNoSeason`,
  unchanged), empty strip ("Nothing waiting on you this week"), no permission (not applicable: every
  career page is behind the session already). The schedule's calendar keeps its two empty lines
  ("No games left on your schedule.", "No games played yet").
- **Copy**: English only, as the game. New strings are listed in `contracts/decisionsStrip.md` and
  `contracts/destinationScreens.md`.
- **Gaps**: none left open; the artboards do not draw the Job page's press record, the Roster page's
  OVR block or the Free agents total. Those three are built with the existing tokens and listed in
  `research.md` R7 for the owner's look in the browser.

## Constitution Check

_GATE: passes before research and again after design._

| Principle                                           | Check                                                                                                                                                                                                                                                                                                                                                                                | Result |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| I. Spec-Driven from Linear                          | The spec holds RED-128 verbatim under "Original Issue" and the owner's three answers under "Clarifications". Every task names its FR. The plan adds no behaviour the spec does not state: the three additions the boards do not draw (Roster, Job, Free agents) are the spec's own FR-012/FR-014 rows. No opportunistic refactor: sub-components other screens import are not moved. | Pass   |
| II. Tested Rules                                    | No simulation rule changes. Every moved or added piece of information has a test on its destination (FR-015, SC-004); every strip row has a row, a cleared and a click test (SC-005); each test is proven to fail with its change reverted (tasks, Polish phase). Tests assert what the coach sees or what is sent to `trackEvent`, not component state.                             | Pass   |
| III. Code Organization                              | camelCase folders and files, no `index`, types in `types.ts`, new components under 200 lines (largest planned: `scheduleView.tsx` about 130, `hqContent.tsx` about 110, `pressDecisionRow.tsx` about 70), `buildDecisionRows.ts` under 150. No barrel. Comments only for a non-obvious why.                                                                                          | Pass   |
| IV. Server-Authoritative, Deterministic Simulation  | Untouched. The client renders what `getHub` decided; the strip invents no play, offer or deadline (its texts are built from snapshot fields).                                                                                                                                                                                                                                        | Pass   |
| V. Isolated Environments and Versioned Data         | No schema, migration or environment change. The browser check runs on the local stack only.                                                                                                                                                                                                                                                                                          | Pass   |
| VI. Measured Features                               | Measurement section of the spec is carried out in `contracts/analytics.md`: events, features, charts, the limit and the sync after the merge. `catalogCoverage.test.ts` stays green.                                                                                                                                                                                                 | Pass   |
| Quality gates (typecheck, lint, prettier, UI check) | Listed in the Polish phase and in `quickstart.md`; the UI check is at 1440×900 and 390 px in the running app, no server started by an agent.                                                                                                                                                                                                                                         | Pass   |

## Project Structure

### Documentation (this feature)

```text
specs/128-central-less-scroll/
├── spec.md
├── plan.md              # This file
├── research.md          # Phase 0: decisions, rationale, alternatives
├── data-model.md        # Phase 1: the decision row and the props that change
├── quickstart.md        # Phase 1: automated and Orca-browser checks, revert check
├── contracts/
│   ├── decisionsStrip.md
│   ├── destinationScreens.md
│   └── analytics.md
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

Every path is under `packages/website/` unless it starts with `specs/` or `docs/`.

```text
game/
├── lib/career/
│   ├── decisionRows/
│   │   ├── buildDecisionRows.ts            # new: snapshot -> rows, FR-005/006/011
│   │   ├── buildDecisionRows.test.ts       # new
│   │   └── types.ts                        # new: DecisionRow
│   └── careerPaths.ts                      # unchanged: News and Job already get the bar
├── components/
│   ├── career/careerBar/components/careerTabs/careerTabs.tsx   # edit: News, Job tabs; HQ stops lighting on them
│   ├── career/careerBar/careerBar.test.tsx                      # edit
│   ├── hq/
│   │   ├── decisionsStrip/                                      # new
│   │   │   ├── decisionsStrip.tsx
│   │   │   ├── decisionsStrip.test.tsx
│   │   │   ├── types.ts
│   │   │   └── components/
│   │   │       ├── decisionRow/{decisionRow.tsx, decisionRow.test.tsx, types.ts}
│   │   │       └── pressDecisionRow/{pressDecisionRow.tsx, pressDecisionRow.test.tsx, types.ts}
│   │   ├── hqPage/components/hqContent/{hqContent.tsx, hqContent.test.tsx (new), types.ts}
│   │   ├── hqPage/components/hqContent/hqContentDemoLeague.test.tsx  # edit: strip and team card in the demo league
│   │   ├── hqPage/components/hqContent/hqContentMarket.test.tsx      # delete (its block leaves)
│   │   ├── hqPage/components/hqSkeleton/hqSkeleton.tsx               # edit: the new grid
│   │   ├── hqLink/{hqLink.tsx, types.ts}                             # edit: optional className
│   │   ├── pressBlock/{pressBlock.tsx, types.ts, pressBlock.test.tsx}# edit: body without its own card; onAnswered
│   │   ├── teamCard/{teamCard.tsx, types.ts, teamCard.test.tsx}      # edit: Team OVR and players
│   │   ├── teamCalendar/{teamCalendar.tsx, teamCalendar.test.tsx}    # edit: no "Full schedule", named region
│   │   ├── weekGameCard/{weekGameCard.tsx, components/gameDayView/gameDayView.tsx,
│   │   │                 components/matchupRow/matchupRow.tsx, components/teamColumn/teamColumn.tsx}  # edit: lg compact
│   │   ├── aroundTheLeague/   # delete aroundTheLeague.tsx, its test and types.ts; keep components/leagueGameRow (weekRecap)
│   │   ├── recentResults/     # delete recentResults.tsx, its test and types.ts; keep components/ (outcomeChip, resultRow)
│   │   ├── rosterPulse/       # delete rosterPulse.tsx, its test and types.ts; keep components/payrollBar
│   │   └── newsBlock/ jobBlock/ tradeProposalsBlock/ renewalsBlock/ marketBlock/ draftBlock/   # delete whole folders
│   ├── roster/rosterHighlights/{rosterHighlights.tsx, rosterHighlights.test.tsx, types.ts}     # new
│   └── schedule/scheduleView/{scheduleView.tsx, types.ts, scheduleView.test.tsx}               # edit: the calendar beside the games
├── screens/
│   ├── scheduleScreen/{scheduleScreen.tsx, types.ts, scheduleScreen.test.tsx}                  # edit: calendar prop
│   ├── rosterScreen/{rosterScreen.tsx, rosterScreen.test.tsx}                                  # edit: the highlights block
│   ├── jobScreen/{jobScreen.tsx, types.ts, jobScreen.test.tsx}                                 # edit: press prop
│   ├── jobScreen/components/latestPress/{latestPress.tsx, latestPress.test.tsx, types.ts}      # new
│   ├── marketScreen/{marketScreen.tsx, types.ts, marketScreen.test.tsx}                        # edit: pool prop
│   ├── marketScreen/components/freeAgentsTab/{freeAgentsTab.tsx, types.ts}                     # edit: the total in the header
│   └── dashboardScreen/dashboardScreen.test.tsx                                                # edit
app/play/{schedule,roster,job,market}/page.tsx                                                  # edit: pass what the hub already holds
lib/analytics/{featureCatalog.ts, eventCatalog.ts, eventProperties.ts}                          # edit
lib/analytics/dashboards/{engagementDashboard.ts, engagementDashboard.test.ts}                  # edit
public/hqPreview.webp                                                                           # NOT touched (stale on purpose, spec Assumptions)
docs/                                                                                           # no change
```

**Structure Decision**: the game's existing layout (`components/<area>/<unit>/`, `screens/`, `lib/`).
The strip is a new unit under `hq/` because it is the Central's own block; the pure row builder sits in
`lib/career/` beside the other pure helpers the Central uses (`recordLabel`, `matchupSides`). No new
package, no shared-package change.

## Complexity Tracking

No constitution violation to justify. Two choices that look like extra work and are not:

| Choice                                                                                                     | Why                                                                                                                                                             | Simpler alternative rejected because                                                                                       |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Leave `hq/aroundTheLeague/components`, `hq/recentResults/components`, `hq/rosterPulse/components` in place | `weekRecap`, `weekGameCard`, `recapTeamLine`, `gameHistory`, `rosterScreen` and `teamCalendar` import them; moving them would touch those screens (Principle I) | Moving them to neutral folders is a rename sweep with no requirement behind it; a follow-up can do it                      |
| Compact week card by `lg:` classes, not a `compact` prop                                                   | The board's compact card is a desktop rule; a prop would need a media-query hook and a layout shift on first paint                                              | A `useMediaQuery` hook adds a client-only branch to a block that renders on the server data path and flashes the full card |
