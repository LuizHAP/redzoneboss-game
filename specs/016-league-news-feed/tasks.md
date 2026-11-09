---
description: 'Tasks for RED-16: the league news feed'
---

# Tasks: League news feed

**Tests**: required (constitution II and VI). **Design**: the artboards `HqNews`, `News`, `HqNewsPhone` and `NewsPhone` on the Design canvas.

## Phase 1: Shared types and storage

- [x] T001 Add `packages/shared/src/types/news.ts` (`NewsType`, `NewsImportance`, `NewsItem`, `HubNewsItem`, `NewsPage`) and `news` on `HubSnapshot` in `packages/shared/src/types/hub.ts`
- [x] T002 Add the table `league_news` in `packages/database/src/schema/leagueNews.ts` (RLS on, unique `dedupe_key`, importance check, index) and its migration with `yarn db:generate`

## Phase 2: The rules and the writer (US1)

- [x] T003 Write the rules in `packages/league/src/domains/news/rules/` (blowout, overtime win, upset, close finish, performance, record, playoff picture), each with a test of a hand-built week
- [x] T004 Write `buildWeekNews` (combine, one item per fact with the higher importance, cap at 12) and the English templates, with tests
- [x] T005 Write the repository and `generateWeekNews` (reads the week, records before it and the plays' player lines; inserts with `ON CONFLICT DO NOTHING`), with a PGlite test that a second run writes nothing
- [x] T006 Call `generateWeekNews` from `advanceSeasonWeek` for the week it closes, inside its transaction; test live, background and fast-forward weeks
- [x] T007 A simulated season on PGlite: every item matches its week's games, none repeats, at most 12 per week, season counts in NFL bands

## Phase 3: The Central and the page (US2, US3)

- [x] T008 `listLeagueNews` (season, `throughWeek`, type, page) and the snapshot's five (`hubSnapshotService`), with tests including "a career sees only the weeks it has played"
- [x] T009 The Central's block `newsBlock` (+ empty state, "Top story" and "Your team" chips, link) per the `HqNews` artboard, with component tests at both widths' class rules
- [x] T010 The page: `app/play/news/page.tsx`, `newsScreen` (filter chips, week groups, importance bars, "Show more", empty state of a filter), `gamePaths.news`, per the `News` artboard, with tests
- [x] T011 Measurement: `news_viewed`, `news_filtered`, `news_item_opened`, a `news` feature entry and the dashboard block, each with a test; `catalogCoverage.test.ts` green

## Phase 4: The recap (US4)

- [x] T012 `buildWeekRecap` and the recap dialog show the week's importance 3 items, unchanged when none, with tests

## Phase 5: Polish

- [x] T013 Mutation checks (each rule, the merge, the cap, the dedupe, the advance hook and the paging on the league side; ten rules on the website side): revert each production change and see its test fail
- [ ] T014 `yarn typecheck`, `yarn lint`, `yarn prettier --check .`, `yarn test`, push, `yarn ci:local <head>`, open the PR "RED-16: Feed de notícias da liga" only after it is green
- [ ] T015 (owner) browser check of the Central and the page at 1440 and 400 px against the artboards
- [ ] T016 After the merge, record the PR and checks here, then `/finish-issue RED-16`
