# Implementation Plan: AI Teams Fire Their Coaches

**Branch**: `lpansarini/red-115-demissao-dos-tecnicos-dos-outros-times` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/115-ai-coach-dismissals/spec.md`

## Summary

When the week that closes the regular season is closed, every AI team of the career's season is
judged with RED-14's Black Monday rule on the trust its results would have given it. A fired team
becomes one "Coaching" news item, and a career whose job is Stable or better receives one offer from
a team that fired, kept apart from RED-14's dismissals so the player is never locked out. A taken
offer moves the career when the season is completed.

Technical approach (details in `research.md`):

- The Black Monday half of `dismissalReason` becomes one pure function (`blackMondayVerdict`) that
  both the player's rule and the AI judging call. RED-14's behaviour does not change (R2).
- The AI judging is a new service, `closeCoachingWeek` (the player's dismissal news, the judging, the AI news and the offer in one place), called
  from `advanceSeasonWeek` inside the week's transaction, after `recordWeekJob` and before
  `advanceSeasonStage`. It reads the season's
  regular games once and the roster strength ranks once, replays all teams through the existing
  `applyGame` from 60 in pure code, and writes `coach_firings` rows (R1, R3).
- Firing news is written by its own service with `insertNews`, outside `buildWeekNews`, so the
  week's limit of 12 never hides one. The player's own dismissal gets the same kind of item with
  importance 3 (R5).
- The offer to an employed coach has its own table, `career_employed_offers`, because an open row in
  `career_dismissals` sends every screen to the Fired screen (R6). It is chosen by a seeded pick over
  the teams that fired (R7).
- Taking it records the answer only. When `advanceSeasonWeek` completes the season, the same
  transaction moves `careers.team_id` for a taken offer and expires a waiting one. `runOffseason`
  then writes the new season's goal row with start trust 50 for a career that just moved (R8).
- The Central shows the offer in a block under the agenda and as one agenda row (`job_offer`); the
  block links to a new screen at `/play/job-offer`, drawn on the canvas as `HqJobOffer`,
  `HqJobOfferPhone`, `JobOffer` and `JobOfferPhone` (R9, R10).
- Three server events, one feature name, one agenda type and three charts (R11).

The schema change is one generated migration: two new tables, nothing changed on an existing table.

## Answers to the points the spec left to the plan

1. **SC-001 (3 to 8 AI firings per Black Monday)**: measured once over three seasons of one
   simulated career: 9, 10 and 6 AI firings, mean 8.3 of 31 judged teams. That is slightly above the
   band. **Question for the owner** (R12): accept 8.3 as a first value, or tune. The plan does not
   give AI teams their own thresholds, as the spec's Assumptions require. The automated test keeps
   to the spec's 1 to 12.
2. **Where an offer to an employed coach lives**: its own table (R6). `verifyPlayer` sets
   `career.dismissed` from any open `career_dismissals` row and `career_job_offers.dismissal_id` is
   not null.
3. **Career deletion**: both new tables are added to `deleteSeasonRows.ts` and
   `deleteJobAndPressRows.ts` (R13), with the test list updated.
4. **Carrying the new team's start trust through `runOffseason`**: the move is already written when
   `runOffseason` starts, so it reads the career's taken-and-moved offer for the completed season and
   writes the next season's `career_season_goals` row with `startTrust` 50 through the existing
   `ensureSeasonGoal` (R8).
5. **The agenda row (RED-140's rules on `main`)**: a new rule `employedOfferItem`, placed after
   `rosterCutItem` and before `jobItem`, only while the offer waits; type `job_offer`, feature
   `central.job_offer` (R9).
6. **Wild Card and RED-116**: the judging runs on the closing week of the regular season, before
   `startPlayoffs`, and reads no seed or playoff state. RED-116's spec is not on `main`, so its
   scenarios could not be read. If it changes what the closing week does, the judging has to stay in
   that transaction before `advanceSeasonStage` (R14).

## Open questions (decided unattended; owner to confirm)

- **Q1, the move's moment (FR-013)**: the move is made when the season completes (`completeEmployedOffer`
  calls `moveCareerToOfferedTeam` before it expires a waiting offer), so the renewals screen already lists the
  new team's players. The first unattended answer (top of `runOffseason`) was reversed in review round 1: the
  renewals decided before `runOffseason` belong to the old team and `planCoachExpirations` would free the new
  team's expiring players. `runOffseason` only starts the new team's season at trust 50 (`startNewTeamSeason`).
- **Q2, SC-001's band**: decided unattended (owner to confirm): accept about 8 firings; SC-001's band is
  3 to 10, the test guards 1 to 12, RED-14's thresholds are unchanged.

## Technical Context

**Language/Version**: TypeScript 5.9.3

**Primary Dependencies**: Next.js 16.4.6 (App Router, `cacheComponents: true`), React 19.2.3,
Tailwind CSS, Radix UI, Drizzle ORM 0.45.4 with drizzle-kit, Zod, posthog-js through `trackEvent`

**Storage**: Supabase Postgres. Two new tables, `coach_firings` and `career_employed_offers`, in one
generated migration. `league_news.type` is plain text, so the type `coaching` needs no migration.

**Testing**: Vitest 3.2.7; PGlite test databases built from the migrations (`createTestDatabase`,
`openServerTestDatabase`); Testing Library with the mocked `trackEvent` and `next/navigation`;
`serverEventsForTest`; the dashboards' catalog and snapshot tests

**Target Platform**: The game under `/play` in the site's Next app, in phone and desktop browsers

**Project Type**: Web application in a Yarn monorepo (`packages/database`, `packages/shared`,
`packages/league`, `packages/website`)

**Performance Goals**: judging 31 teams adds one read of the season's regular games and one of the
strength ranks to the closing week (SC-005); the Central reads the offer only while the season is in
the playoffs

**Constraints**: all of it inside the week's existing transaction; closing a week twice writes
nothing twice (unique keys, `onConflictDoNothing`); an offer never blocks playing or advancing
(FR-014); migrations safe for the previous release (FR-017); services under 150 lines, components
under 200

**Scale/Scope**: 3 user stories, 2 tables, 1 news type, 3 events, 1 feature, 1 agenda type, 3
charts, 1 new route, about 45 files touched or added

### Validation limits

The new UI writes one thing: the answer to the offer, `accept` or `decline`, of the offer's id. The
Server Action validates `offerId` as a non-empty string and `answer` as an enum in Zod, and the
league service refuses anything but the career's own waiting offer with a 409. No free text, no
length or format limit applies. There is no core-api in this repository.

### Contract status

Everything is in this repository. `advanceSeasonWeek`'s result gains two fields; `getHub` gains
`employedOffer`; a new Server Action `answerEmployedOffer`; a new route `/play/job-offer`
(`contracts/`).

### States

| State               | Where it is defined                                 | Shown                                                                 |
| ------------------- | --------------------------------------------------- | --------------------------------------------------------------------- |
| Waiting             | spec Design source, boards `HqJobOffer`, `JobOffer` | facts, "Take the job" and "Decline"                                   |
| Taken               | same boards, "After Take the job"                   | green line "You move to the {team} when this season ends", no buttons |
| Pending (answering) | spec FR-011                                         | both buttons disabled while the action runs                           |
| Error               | `role="alert"` line as on the Fired screen          | the action's message, buttons enabled                                 |
| No offer            | `/play/job-offer` redirects to the Central          | no block, no agenda row                                               |
| Loading             | the Central's `HqSkeleton` and the page's Suspense  | unchanged                                                             |
| No permission       | `requireTeamPlayer` as every game page              | unchanged                                                             |
| News empty          | the news page's existing empty state                | unchanged for the Coaching filter                                     |

### Copy

All English. New strings: "Coaching" (news type label and filter chip), "{Team} fire their head
coach" and the bodies in `contracts/newsCoaching.md`; "Job offer", "Waiting", "Accepted", "Offer
details", "fired their coach", "Take the job", "Decline", "The Panthers want you as their coach",
"They fired their coach after the regular season. Your {Team} job is safe: you coach them until this
season ends, and the move happens then. An offer you leave unanswered expires.", "You will coach the
{Team}", "Your answer is saved. The {Team} finish this season with you.", "You move to the {Team}
when this season ends", "Until then you stay with the {Team} and play on. Every trust meter restarts
at 50 with the {Team}.", "Declining changes nothing. Your trust meters and goal stay as they are,
and you can keep playing the season.", "Back to the Central", and the agenda row "Job offer:
{Team}", "They fired their coach. Answer before the season ends", "Offer". Reused: "Roster", "This
season", "Starts at", "The owner would set the goal".

### Design source

The published canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz), page
"Carreira": `HqJobOffer` (1440 px) and `HqJobOfferPhone` (400 px) for the Central block, `JobOffer`
(1440 px) and `JobOfferPhone` (400 px) for the screen; each shows two states side by side, Waiting
and "After Take the job". Local copies in
`/private/tmp/claude-501/-Users-luiz-Documents-Projetos-Pessoal-endzone-simulator/00a165be-7e41-4275-acd0-0d39633f58da/scratchpad/canvas115/project/`.
They start from the `Fired` artboard's offer card (`offerCard.tsx`): the team mark, name and
division, a three-column strip (Roster, This season, Starts at 50), the goal line, then, new here, a
sentence about keeping the current job and two buttons.

Differences from the Fired screen's card, drawn on purpose: a left border in the primary color and a
status pill ("Waiting", "Accepted"), an "Offer details" link on the block, a second button
("Decline", outline), and the green confirmation after taking. The news item uses the existing news
card and the filter chip comes from `NEWS_TYPES`; neither needs an artboard.

Deviations the build makes on purpose: none planned. The artboards use inline styles and a sample
Carolina Panthers offer for the Packers; the build uses the game's tokens (`Card`, `Button`,
`TeamMark`, `bg-card`, `border-primary`) as every other screen does. The canvas's "Back to the
Central" link points to a Roster board; the build links to `gamePaths.dashboard`.

## Constitution Check

_GATE: Must pass before Phase 0 research. Re-check after Phase 1 design._

| Principle                                   | Check                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Result                            |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| I. Spec-Driven from Linear                  | The spec copies RED-115 verbatim and its clarifications were decided unattended; the owner confirms them before `/speckit-implement`. Every file below maps to an FR (see Project Structure). RED-14's rule keeps its behaviour: the only edit to `dismissalRule.ts` is calling the extracted function (FR-002). Nothing outside the spec is built: no named coaches, no change to RED-14's offers, no tuning of thresholds.                                                                             | Pass (owner confirmation pending) |
| II. Tested Rules (NON-NEGOTIABLE)           | Tests come first in every story: the rule, the replay, the judging, the news wording, the offer condition and choice, the answer and the move, the start trust, the agenda row, both screens, the action and the events. The firing rate is a band (1 to 12 for one season) over the simulated season, never an exact count; SC-002 uses a team that loses and one that wins every game. Each test is shown to fail with its change reverted (Polish). Full suites of every touched workspace in Polish. | Pass                              |
| III. Code Organization                      | camelCase folders and files named for what they do, no `index`, no barrels. `advanceSeasonWeek.ts` is 167 lines today, already past the 150-line service limit; it gains two calls and two result fields (about 8 lines) and all the new work lives in `closeCoachingWeek.ts` and `completeEmployedOffer.ts`. Services under 150 lines, components under 200, types in `types.ts`.                                                                                                                       | Pass                              |
| IV. Server-Authoritative, Deterministic     | The server judges, writes the news and chooses the offered team; the choice is a seeded pick, so the same season always gives the same offer. The browser shows what the server read and sends the answer. No client-side invention of a firing or an offer.                                                                                                                                                                                                                                             | Pass                              |
| V. Isolated Environments and Versioned Data | One generated migration with two new tables, nothing dropped or made stricter (FR-017), so the previous release runs on the new schema. Manual checks on the local Supabase only; no developer machine reaches the real project.                                                                                                                                                                                                                                                                         | Pass                              |
| VI. Measured Features                       | `league_coaches_fired`, `employed_offer_made` and `employed_offer_answered` in `eventProperties.ts` and `eventCatalog.ts`, sent only through `captureServerEvent`; `central.job_offer` in `featureCatalog.ts`; the agenda type `job_offer`; three charts in a new `coachingCharts.ts`; `catalogCoverage.test.ts` passes; `/sync-dashboards` after the merge. No email or name in the events.                                                                                                             | Pass                              |

Re-check after Phase 1 design: unchanged, all pass. Q1 does not break a principle; it is a spec
decision the owner confirms.

## Project Structure

### Documentation (this feature)

```text
specs/115-ai-coach-dismissals/
├── spec.md
├── plan.md              # This file
├── research.md          # Phase 0: decisions R1 to R15
├── data-model.md        # Phase 1: the two tables, the views, the state of an offer
├── quickstart.md        # Phase 1: automated checks and the manual scenarios in the Orca browser
├── contracts/
│   ├── closeWeek.md         # what advanceSeasonWeek returns and the league services' signatures
│   ├── newsCoaching.md      # the news item and the filter
│   ├── employedOffer.md     # the route, the Server Action, the views and the Central block
│   └── events.md            # events, feature, agenda type and charts
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
packages/database/src/schema/
├── coachFirings.ts                    # new: coach_firings (FR-004)
├── coachFirings.test.ts               # new: the table's keys and checks
├── careerEmployedOffers.ts            # new: career_employed_offers (FR-010)
├── careerEmployedOffers.test.ts       # new
└── schema.ts                          # + two exports
supabase/migrations/<timestamp>_ai_coach_firings.sql   # generated by yarn db:generate, with meta/

packages/shared/src/types/
├── news.ts                            # NEWS_TYPES + 'coaching' (FR-005)
└── job.ts                             # + EmployedOfferView, EMPLOYED_OFFER_STATUSES, CoachFiringReason

packages/league/src/domains/job/
├── blackMondayRule/blackMondayRule.ts (+ .test.ts)      # new, pure: blackMondayVerdict (FR-002)
├── dismissalRule/dismissalRule.ts                       # calls blackMondayVerdict
├── jobThresholds/jobThresholds.ts                       # + EMPLOYED_OFFER (FR-009, FR-015)
├── offerChoice/offerChoice.ts                           # hash is exported, nothing else changes
├── leagueJudgement/
│   ├── replayTeamSeason.ts (+ .test.ts)                 # new, pure: a team's trust over its games (FR-003)
│   ├── judgeAiTeams.ts (+ .test.ts)                     # new, pure: who is fired (FR-001)
│   └── types.ts
└── employedOffer/
    ├── employedOfferRule.ts (+ .test.ts)                # new, pure: condition and seeded pick (FR-009)
    └── types.ts
packages/league/src/domains/news/rules/coaching/coachingNews.ts (+ .test.ts)   # new, pure (FR-005, FR-008)

packages/league/src/repositories/job/
├── loadSeasonRegularResults.ts        # new: the season's regular games, one read (FR-003)
├── coachFiringRows.ts                 # new
└── employedOfferRows.ts               # new

packages/league/src/services/job/
├── leagueCoaches/
│   ├── closeCoachingWeek.ts (+ .test.ts)                # new: what the closing week does about coaches (FR-001)
│   ├── judgeLeagueCoaches.ts (+ .test.ts)               # new: judging and rows (FR-001, FR-004)
│   ├── writeCoachingNews.ts (+ .test.ts)                # new: the AI and player items (FR-005, FR-006, FR-008)
│   └── aiFirings.simulation.test.ts                     # new: the band over a simulated season (SC-001)
└── employedOffer/
    ├── offerEmployedJob.ts (+ .test.ts)                 # new: makes the offer (FR-009)
    ├── answerEmployedOffer.ts (+ .test.ts)              # new: take or decline (FR-011, FR-012)
    ├── completeEmployedOffer.ts (+ .test.ts)            # new: the move and the expiry (FR-013)
    ├── startNewTeamSeason.ts (+ .test.ts)               # new: start trust 50 after a move (FR-013)
    └── loadEmployedOffer.ts (+ .test.ts)                # new: the view the Central reads (FR-011)
packages/league/src/services/season/advanceSeasonWeek.ts      # + 3 calls, + 2 result fields
packages/league/src/services/season/types.ts                  # + the result's types (if the result is typed there)
packages/league/src/services/offseason/runOffseason.ts        # + startNewTeamSeason call
packages/league/src/services/career/careerDeletion/deleteSeasonRows.ts          # + coach_firings
packages/league/src/services/career/careerDeletion/deleteJobAndPressRows.ts     # + career_employed_offers
packages/league/src/testing/regularSeasonForTest.ts           # new: plays a career's regular season from a result rule
packages/league/src/testing/careerWithEverythingForTest.ts    # + one row in each new table
packages/league/src/services/career/deleteCareers.test.ts     # + the two tables in CAREER_TABLES

packages/website/lib/analytics/
├── eventProperties.ts                 # + 3 server events, AgendaItemType + 'job_offer'
├── eventCatalog.ts                    # + 3 entries
├── featureCatalog.ts                  # + 'central.job_offer'
└── dashboards/
    ├── coachingCharts.ts (+ .test.ts) # new: 3 charts
    ├── engagementDashboard.ts         # + ...COACHING_CHARTS (one line)
    └── __snapshots__/existingDashboards.test.ts.snap   # updated on purpose, only the new charts

packages/website/game/
├── navigation/gamePaths.ts            # + jobOffer
├── lib/career/careerPaths.ts          # + jobOffer is not a career tab: unchanged (checked in T049)
├── lib/news/newsTypeLabels.ts         # + coaching in both records
├── server/
│   ├── actions/employedOffer/answerEmployedOffer.ts (+ .test.ts)   # new Server Action
│   ├── actions/season/advanceWeek.ts (+ .test.ts)                  # sends league_coaches_fired, employed_offer_made, employed_offer_answered (expired)
│   └── data/
│       ├── hub/getHub.ts (+ .test.ts)                              # + employedOffer
│       ├── hub/types.ts                                            # HubRead + employedOffer
│       ├── hub/agenda/{types.ts, employedOfferItem.ts, agendaRules.ts} (+ tests)   # the row
│       └── job/getEmployedOffer.ts (+ .test.ts)                    # new, for the screen
├── components/hq/
│   ├── hqJobOffer/hqJobOffer.tsx (+ .test.tsx, types.ts)           # new: the Central block
│   └── hqPage/…/hqContent/{hqContent.tsx, types.ts}                # the block and the order classes
├── components/job/employedOfferFacts/employedOfferFacts.tsx (+ types.ts, test)   # the facts both screens share
├── screens/
│   ├── jobOfferScreen/jobOfferScreen.tsx (+ .test.tsx, types.ts)   # new
│   └── dashboardScreen/{dashboardScreen.tsx, types.ts}             # + employedOffer prop
├── screens/newsScreen/components/newsFilters/                      # unchanged: chips come from NEWS_TYPES; test added
└── __tests__/mocks/{employedOffer.ts, agenda.ts, hubSnapshot.ts}   # fixtures
packages/website/app/play/
├── job-offer/page.tsx (+ page.test.tsx)   # new route (Next names under app/)
└── dashboard/page.tsx                     # passes employedOffer
```

**Structure Decision**: the rules are pure files in `league/domains/job` (the folder RED-14's rules
already live in), the database work in `league/repositories/job`, the orchestration in
`league/services/job/leagueCoaches` and `league/services/job/employedOffer`, and the Central's
copy, agenda row and screens in `website/game`, as RED-14 and RED-140 did. No new package.

## Complexity Tracking

No constitution violations to justify.

One cost worth naming: the offer facts (team, three stats, goal line) exist twice, in the Fired
screen's `offerCard.tsx` and in the new `employedOfferFacts.tsx`. Extracting them from `offerCard.tsx`
would touch RED-14's screen for no requirement of this spec (constitution I forbids opportunistic
refactors), so the new component is built on the same tokens and labels (`GOAL_LABELS`,
`rankLabel`, `JOB_START.NEW_TEAM`) and the Fired screen stays as it is.
