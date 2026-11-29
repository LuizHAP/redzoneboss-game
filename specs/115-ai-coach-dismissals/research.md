# Research: AI Teams Fire Their Coaches

Read on 2026-11-28 in the worktree `.worktrees/red-115` (branch
`lpansarini/red-115-demissao-dos-tecnicos-dos-outros-times`, base `ea8d3430` plus the spec commit
`b58ec10f`). Versions in use: Next 16.4.6 with `cacheComponents: true`, React 19.2.3, TypeScript
5.9.3, Vitest 3.2.7, Drizzle 0.45.4.

The design source is the published "Redzone Boss Admin" canvas, page "Carreira": `HqJobOffer`,
`HqJobOfferPhone`, `JobOffer` and `JobOfferPhone`, each with a Waiting and an "After Take the job"
state.

The spec named the points the plan settles: the measured firing rate against SC-001 (R12), the
table for the offer (R6), career deletion (R13), carrying the new team's start trust through
`runOffseason` (R8) and the agenda row (R9). R8 and R12 raise a question each.

---

## R1. Where the AI judging runs

**Decision**: a new service `closeCoachingWeek(tx, seasonId, week, job)` in
`packages/league/src/services/job/leagueCoaches/closeCoachingWeek.ts`. `advanceSeasonWeek` calls it right
after `recordWeekJob` and `recordWeekPress` and before `recordWeekPoints`, so before
`advanceSeasonStage` turns the regular season into the playoffs. It writes the player's own dismissal item
(any week), then returns `{ firings, ownerFirings, offer }` or `null`. It does its own guard: the season belongs to a career,
`season.status === 'regular'` and `week >= season.totalWeeks`; the career exists.

**Rationale**:

- `advanceSeasonWeek` already closes a week in one transaction, in this order: `generateWeekNews`,
  `recordWeekJob`, `recordWeekPress`, `recordWeekPoints`, `runWeekMarket`, `runWeekTrades`,
  `removeOtherGamesPlays`, `advanceSeasonStage`. After `advanceSeasonStage` the season is `playoffs`,
  so the guard `status === 'regular'` is the same one `recordWeekJob` and `generateWeekNews` use
  for `closesRegularSeason`. A second close finds `playoffs` and does nothing.
- The week's games are all final at this point (the function throws a 409 otherwise), and
  `removeOtherGamesPlays` only removes plays, not games.
- It does not depend on what `recordWeekJob` did. `recordWeekJob` returns at once for an inactive
  career or an open dismissal; the AI teams are judged anyway (FR-001), and the job result is only
  read for the player's own dismissal (news, R5) and to know if the career can get an offer (R7).
- `advanceSeasonWeek.ts` is 167 lines, over the 150-line service limit before this change. It gets
  one call and the result fields; the work is elsewhere.

**Alternatives considered**:

- _Inside `recordWeekJob`_: it is about the career's team, returns early in three cases and is 185
  lines. Rejected: the AI judging must not inherit its early returns.
- _In `advanceSeasonStage`_: it is the stage machine and knows nothing of coaches. Rejected.
- _A stored job per AI team, updated every week_: spec Assumptions say the AI trust needs no stored
  history. Rejected (R3).

---

## R2. One Black Monday rule for the player and the AI

**Decision**: a new pure file `packages/league/src/domains/job/blackMondayRule/blackMondayRule.ts`
exports `blackMondayVerdict({ score, owner, goal }): 'job_score' | 'owner' | null`, built only from
`DISMISSAL.BLACK_MONDAY_SCORE_UNDER` and `DISMISSAL.BLACK_MONDAY_OWNER_UNDER`. When both lines are
crossed the verdict is `job_score`, the broader reason. `dismissalReason` keeps the streak rule and
the `closesRegularSeason` guard and returns `'black_monday'` when the verdict is not `null`.

**Rationale**: FR-002. Today the Black Monday half sits inside `dismissalReason` with the streak
rule (`dismissalRule.ts` lines 20 to 25 of the function): the owner-expected test (`contend` or
`playoffs`), `owner < 20`, `score < 30`. The AI rule needs exactly that without the streak. Extracting
it keeps one source for the thresholds and leaves `dismissalReason`'s result the same for every
input; `dismissalRule.test.ts` stays unchanged and must pass untouched.

**Alternatives considered**:

- _Calling `dismissalReason` with `recentScores = [score]` and a `week` under the grace weeks_: it
  works by accident (one score cannot make a streak), and a later change to the streak rule would
  reach AI teams silently. FR-002 and FR-003 forbid it. Rejected.
- _Copying the two comparisons into the AI judging_: two places for the same line. Rejected.

---

## R3. The AI teams' trust, replayed from the games

**Decision**:

- `packages/league/src/repositories/job/loadSeasonRegularResults.ts` reads the season's completed
  regular games once (`playoffRound is null`, `status = 'completed'`) as
  `{ week, homeTeamId, awayTeamId, homeScore, awayScore }[]`. The service reads the ranks once with
  `loadTeamStrength` and passes both to pure code (SC-005).
- `domains/job/leagueJudgement/replayTeamSeason.ts` takes one team's games in week order, the ranks
  and returns `{ trust, score, record, goal }`. It folds the games through `applyGame` from
  `{ 60, 60, 60 }` (`JOB_START.NEW_CAREER`), with `ownRank`, `opponentRank`, `winsBefore`,
  `gamesBefore`, `expectedWinRate(ownRank)` and the streak, the same inputs `recordWeekJob` passes.
  The goal is `goalForRank(ownRank)`. No press effect is applied.
- `domains/job/leagueJudgement/judgeAiTeams.ts` groups the games by team once, replays each team but
  the career's, asks `blackMondayVerdict` and returns the firings with their facts.

**Rationale**: `jobSecurity.simulation.test.ts` already does this for the 32 teams with the same
functions, so the replay is proven code run in the same way. The ranks used are the ones at the
closing week, the same `loadTeamStrength` the player's goal is frozen from (the player's rank is
frozen when the goal row is first read; AI replays use the closing ranks, a small difference the
spec accepts by calling it a replay).

**Alternatives considered**:

- _One query per team (`loadTeamResults`)_: 31 reads. SC-005 allows one. Rejected.
- _Storing each AI team's standing every week_: 31 inserts a week for a value used once a season.
  The spec's Assumptions say no. Rejected.

---

## R4. Storing the firings

**Decision**: a new table `coach_firings` (`packages/database/src/schema/coachFirings.ts`): `id`,
`season_id`, `team_id`, `week`, `reason` (`job_score` or `owner`), `wins`, `losses`, `ties`, `goal`,
`owner`, `fans`, `locker_room`, `job_score`, `created_at`; unique on `(season_id, team_id)`. Rows are
inserted with `onConflictDoNothing` and `returning`, so only newly written firings feed the news and
the offer.

**Rationale**: FR-004 asks for a record. Seasons belong to a career (`seasons.career_id`), so a
firing is a fact of that career's season and `(season_id, team_id)` is the natural key. It gives the
offer a pool to pick from, the news their facts and the event its counts without a second replay.
The row stays after the season, as `career_dismissals` does.

**Alternatives considered**:

- _Reusing `career_dismissals`_: its `career_id` is the player's, an open row sends every screen to
  the Fired screen (R6) and it has a unique open row per career. Rejected.
- _No table, news only_: the offer and the event need the pool and the counts in the same
  transaction, and FR-004 asks for a record. Rejected.

---

## R5. The news

**Decision**:

- `NEWS_TYPES` gains `'coaching'` in `packages/shared/src/types/news.ts`. `league_news.type` is
  plain text, so no migration. `newsTypeLabels.ts` gets `coaching: 'Coaching'` in both records, and
  `newsFilters.tsx` needs no edit because its chips come from `NEWS_TYPES`.
- A pure `coachingNews.ts` in `domains/news/rules/coaching/` builds `BuiltNews[]` from the firings'
  facts and the team names: importance 2 for an AI team and 3 for the player's, title "{Nickname}
  fire their head coach", the body names the team, record, goal and reason, no coach name,
  `dedupeKey` `<seasonId>:<week>:coaching:<teamId>`, `teamIds: [teamId]`.
- `writeCoachingNews.ts` writes the new firings' items and, when `recordWeekJob` returned a
  dismissal, the player's item, with `insertNews` directly. They never pass through `buildWeekNews`,
  so `MAX_NEWS_PER_WEEK` (12) does not cut them (FR-006).
- The player's team is never an AI firing, so its item has no twin (the edge case of the spec). The
  item is `yours` because `toHubNewsItem` sets it from `teamIds` (no new marker).

**Rationale**: the dedupe key is unique in the table and `insertNews` uses `onConflictDoNothing`, so
a repeat adds nothing (FR-006, SC-003). Importance 3 shows an item as a week highlight on the Central
and in the top five, which is what a player's own dismissal should do; importance 2 is a plain
league item.

The wording is in `contracts/newsCoaching.md`. A kept goal phrase for every goal, including
`rebuild`, because an AI team with that goal can still be fired on the job score.

**Alternatives considered**:

- _Adding a `coaching` rule to `buildWeekNews`_: that function slices to 12 after sorting; a rule
  there competes with the week's other items. Rejected by FR-006.
- _A sixth `type` column or a table for the news_: no.

---

## R6. The offer to an employed coach has its own table

**Decision**: a new table `career_employed_offers`
(`packages/database/src/schema/careerEmployedOffers.ts`): `id`, `career_id`, `season_id`, `team_id`
(the offered team), `strength_rank`, `own_strength_rank`, `wins`, `losses`, `ties`, `goal`,
`job_score`, `status` (`waiting`, `taken`, `declined`, `expired`), `created_at`, `answered_at`,
`moved_at`; unique on `(career_id, season_id)`.

**Rationale**:

- `verifyPlayer` computes `career.dismissed` from
  `exists (select 1 from career_dismissals d where d.career_id = … and d.resolved_at is null)`, and
  `playerAction` refuses any action of a dismissed career (`career_dismissed`), the pages
  `requireTeamPlayer` redirect it to the Fired screen. An offer that lived on a dismissal row would
  lock the player out of the game while he is employed.
- `career_job_offers.dismissal_id` is `not null` and references `career_dismissals`.
- The row keeps the facts the events need at answer time (`strength_rank`, `own_strength_rank`,
  `job_score`) so no ranks are read again.
- One per career and season is the table's unique key, which is also what makes a repeated close
  add no second offer.

**Alternatives considered**:

- _A nullable `dismissal_id` on `career_job_offers`_: the migration makes a column looser on an
  existing table and the offers list `readOffers(dismissalId)` would need a second shape. FR-017 allows
  only new tables or nullable columns, but the dismissal-bound reads stay simpler without a mixed
  table. Rejected.
- _A column on `careers`_: it would be read on every `verifyPlayer` and mixes a season's offer with the
  career. Rejected.

---

## R7. When the offer is made and which team

**Decision**:

- Condition (`employedOfferRule.ts`, pure): at least one new AI firing, the career has no open
  dismissal after `recordWeekJob` ran, and the career's job score after the closing week is at least
  `EMPLOYED_OFFER.MIN_SCORE`, a new named value in `jobThresholds.ts` set to `STATUS_FROM.STABLE`
  (50). The score is the latest `career_job_standings` row of the career's team and season
  (`readLatestStandings(…, 1)`), or the start trust's score when there is none (a bye with no earlier
  game cannot happen in practice).
- Choice: `chooseEmployedOffer(seed, firedTeamIds)` sorts the ids and takes the one at
  `hash(seed) % count`, with `hash` the existing function of `offerChoice.ts` (now exported) and the
  seed `employed:<careerId>:<seasonId>`. The same season always gives the same offer (FR-009).
- `offerEmployedJob` writes the row with the team's rank from the same ranks map, its record and goal
  from the firing row, the career's own rank (from its season goal row) and its job score.

**Rationale**: the offer must not depend on the clock or on an RNG with state (constitution IV). The
hash is the one RED-14's `chooseOffers` uses; exporting it is a one-word change, not a copy. The score
is read from what `recordWeekJob` wrote, the same value the Central's job card shows.

**Alternatives considered**:

- _Choosing the strongest fired team_: the player would always get the same best roster; a spread is
  what RED-14's offers do. The spec asks for a seeded pick. Rejected.
- _`loadJobStanding` for the score_: it needs the record and adds the unapplied press effect, which
  belongs to the next game. The recorded score is the closing week's. Rejected.

---

## R8. Taking an offer, the move and the new team's start trust

**Decision**:

- `answerEmployedOffer(db, careerId, offerId, answer)` locks the offer row (`for update`) where the
  career matches and `status = 'waiting'`, then sets `taken` or `declined` and `answered_at`. Any
  other state is a 409 "There is no open offer like that." A taken offer cannot be taken back or
  declined afterwards (FR-012). It changes nothing else: not `careers.team_id`, not the goal, not
  the trust.
- `completeEmployedOffer(tx, season)` runs in `advanceSeasonWeek` right after `advanceSeasonStage`
  when the transition is `season_completed`: a `taken` offer moves `careers.team_id` to the offered
  team and sets `moved_at`; a `waiting` one becomes `expired`. It returns what the analytics need
  (`expired` facts).
- `startNewTeamSeason(tx, careerId, completedSeasonId, nextSeasonId)` runs in `runOffseason` right
  after `openNextSeason`. When the career has a `taken` offer with `moved_at` for the completed
  season, it calls the existing `ensureSeasonGoal(tx, careerId, nextSeasonId, teamId,
JOB_START.NEW_TEAM)`. That writes the goal row with `start_trust` 50 for the new team. Nothing
  changes in `ensureSeasonGoal`, `recordWeekJob` or `loadJobStanding`: they all read the goal's
  `start_trust` when they build the base.
- `runOffseason` already reads `careers.team_id` for the coach's renewals, the releases and the
  market, so after the move they are the new team's (FR-013 "runs the new team's renewals, draft and
  market").

**Rationale**: the job code's whole model of "starts at" is the goal row's `start_trust`. A dismissal
offer (`acceptJobOffer`) writes the row with 50 for the current season. For the next season the row
does not exist when the offseason opens, so it is written there. Writing it in `runOffseason` (an
eager write) uses the roster at that moment (after the offseason's changes, before the draft); for
the ordinary case the row is created on the first read of the new season's job or Central, which is
right after `runOffseason` returns, so the rank is the same in practice.

**Alternatives considered**:

- _A lazy start trust: `ensureSeasonGoal` looks for a moved offer when it creates a row_: it adds a
  lookup to a function three callers use and ties the job's start value to the offers table.
  Rejected.
- _Moving in `runOffseason` instead of in the completing transaction_: see Q1 below.

**Q1, to confirm with the owner (PENDING OWNER)**: the spec (FR-013, Clarifications) moves the
career in the transaction that completes the season. From then until `runOffseason`, every read keyed
on `player.teamId` shows the new team for the season the player played with the old one:

- the Central (`app/play/dashboard/page.tsx` calls `getHub(player)`, which calls
  `loadHubSnapshot(db, player.teamId, …)`), whose `seasonResult` and `playoffs` blocks are then the new
  team's, and `getPlayoffBracket` and `SeasonBracket` highlight the new team;
- the season card (RED-133): `createSeasonCard` passes `player.career.teamId` and
  `readSeasonCardFacts` reads that team's record and finish in the completed season, so a coach who
  takes an offer creates a card about a team he did not coach.

The alternative is to call the move at the top of `runOffseason`, in the transaction that already
locks the completed season and before it reads `careers.team_id`. It still happens "before the
offseason", the next season still opens with the new team (SC-004) and the finished season stays the
old team's. The move is one function, `moveCareerToOfferedTeam(tx, careerId, offer)`, with one call
site, so either choice is a one-line change. The plan builds FR-013 as written and asks.

---

## R9. The Central: the block, the agenda row and the read

**Decision**:

- `getHub` reads `loadEmployedOffer(db, careerId, seasonId)` only when `snapshot.season?.status ===
'playoffs'` (the offer exists from the closing week to the season's end; after that it is taken
  and moved, declined or expired). `HubRead` gains `employedOffer: EmployedOfferView | null`.
- The Central renders `HqJobOffer` between the agenda card and the week card in the left column,
  `data-testid="hq-block"`; the order classes of the cards after it move up by one
  (`order-2` week card becomes `order-3`, and so on).
- A rule `employedOfferItem` in `agenda/employedOfferItem.ts` is added to `AGENDA_RULES` after
  `rosterCutItem` and before `jobItem`, only for a `waiting` offer: type `job_offer`, title "Job
  offer: {Nickname}", reason "They fired their coach. Answer before the season ends", cta "Offer",
  `to: gamePaths.jobOffer`, `feature: 'central.job_offer'`, tone `normal`. `AgendaSource` gains
  `employedOffer`. `readAgenda` passes it.
- `AgendaItemType` gains `'job_offer'`.

**Rationale**: the agenda is an ordered list of rules over the hub snapshot (`agendaRules.ts`,
`buildAgenda.ts`, cap of five); a new rule enters without touching the card (spec finding 8). The
offer cannot coexist with the offseason items (renewals, draft, roster cut) because it lives only in
the playoffs, so the position among them only matters for the first five. It is a decision with a
deadline, so it goes before the pressure row, which is information.

A `taken` offer is not pending, so it has no row; the block shows the green line.

**Alternatives considered**:

- _Putting `employedOffer` in `HubSnapshot` (league)_: `hubSnapshotService.ts` is already 192 lines and
  the agenda is built in the website. Rejected, as RED-140 did.
- _Reading the offer on every hub read_: one extra query on every page for a row that exists in the
  playoffs only. Rejected.

---

## R10. The offer screen

**Decision**: a route `app/play/job-offer/page.tsx` (`gamePaths.jobOffer` = `/play/job-offer`)
renders `JobOfferScreen` with `getEmployedOffer(player)`. No offer (answered and moved, expired, or
never made) redirects to the Central. The page is not a career tab, so `careerPaths.ts` is unchanged.
Taking and declining call one Server Action, `answerEmployedOffer`, with `playerAction` (so a
fast-forwarding career gets `career_busy` as everywhere); on success the screen refreshes
(`refresh()` in `playerAction`) and shows the accepted state or, on decline, goes to the Central. The
Central block uses the same action.

**Rationale**: the spec's Design source asks for a block that links to a screen to read and answer;
the artboards show both with the same two buttons. A `/play/job-offer` path names it for what it is,
next to `/play/job` and `/play/fired`.

**Alternatives considered**: a modal on the Central (not drawn); the Fired screen (it is for a
dismissed coach and `requireDismissedPlayer` guards it). Rejected.

---

## R11. Analytics

**Decision**: three server events, one feature and one agenda type, all in the catalogs, and three
charts in a new `dashboards/coachingCharts.ts` added to Engajamento with one `...COACHING_CHARTS`
line (the pattern RED-140's `agendaCharts.ts` set). Details in `contracts/events.md`.

- `league_coaches_fired` is sent by the `advanceWeek` action from `advanced.blackMonday`, once per
  career's Black Monday, even with zero firings (the average needs the zeros).
- `employed_offer_made` from the same place when `blackMonday.offer` is not null.
- `employed_offer_answered`: `accepted` and `declined` from `answerEmployedOffer`; `expired` from
  `advanceWeek` when `advanced.offerExpired` is not null.
- `central.job_offer` `feature_used` from the agenda row (`feature` field) and from the block's
  "Offer details" link (`trackEvent`).

**Rationale**: constitution VI and CLAUDE.md: funnel and outcome events are sent by the server through
`captureServerEvent`; the same place already sends `coach_dismissed`. The feature name follows the
`central.*` pattern. The existing `central_clicks_by_destination` chart is not touched, so the
RED-130 snapshot of Engajamento changes only by the new charts.

**Alternatives considered**: sending `employed_offer_made` from `answerEmployedOffer`'s caller: no,
the offer is made in the week's close, not by a player action.

---

## R12. The measured firing rate (SC-001)

**Method**: one run on 2026-11-28 of a throwaway Vitest file (deleted afterwards, not part of the
change): `startCareer` for `team-kc` on PGlite, `fastForwardWeek` through three seasons, and for each
season's regular games the replay of R3 for all 32 teams with the closing `loadTeamStrength` ranks,
checked with `DISMISSAL.BLACK_MONDAY_SCORE_UNDER` and `BLACK_MONDAY_OWNER_UNDER`. Press effects are
not applied.

**Result**:

| Season | Firings | Of them: owner only, score only, both | AI firings             |
| ------ | ------- | ------------------------------------- | ---------------------- |
| 1      | 9       | 0, 1, 8                               | 9                      |
| 2      | 10      | 3, 2, 5                               | 10                     |
| 3      | 7       | 0, 4, 3                               | 6 (KC is the player's) |

Mean over the three seasons: 8.7 of 32 teams, 8.3 of the 31 AI teams. By goal over the three seasons:
contend 7, playoffs 12, above .500 5, rebuild 2. Teams fired at or around .500 (8.5-8.5, 8-9, 9-8) were all
`contend` teams whose owner expected more.

**Reading**: the mean sits slightly above SC-001's band of 3 to 8; one run of three seasons is noisy
(spread 6 to 10). The automated test keeps to the spec's 1 to 12. The plan does not invent AI
thresholds (spec Assumptions); the numbers are the question:

**Q2 (PENDING OWNER)**: accept about 8 to 9 firings a season for a first release (the band's upper
edge, with RED-14's own test accepting up to 12) and watch `league_coaches_fired` in PostHog, or tune
RED-14's shared thresholds, which would also change the player's Black Monday. Tuning is outside this
spec.

---

## R13. Career deletion

**Decision**: `deleteSeasonRows.ts` deletes `coach_firings` by `scope.seasonIds` before the seasons go
(it already deletes `league_news` and `team_stats` the same way); `deleteJobAndPressRows.ts` deletes
`career_employed_offers` by `scope.careerIds`. `careerWithEverythingForTest.ts` gets one row in each,
and `deleteCareers.test.ts`'s `CAREER_TABLES` lists both, so a career with every kind of row proves
the deletion (FR-016).

**Rationale**: the two files already split the tables by the key they hang from (a season, a career),
and RED-134's migration `20261126205650_career_delete_foreign_key_indexes.sql` added the foreign-key
indexes deletion needs. The new tables carry their own: `coach_firings` is unique on
`(season_id, team_id)` and indexed on `team_id`; `career_employed_offers` is unique on
`(career_id, season_id)` and indexed on `season_id` and `team_id`.

---

## R14. Wild Card, Black Monday and RED-116

The judging happens in the closing week of the regular season, before `startPlayoffs` seeds the
bracket; it reads games and strength ranks, never seeds, byes or playoff status. A fired team that
reaches the playoffs plays them as before (spec Assumptions). RED-116's spec is not on `main`
(`specs/` has no 116), so its scenarios could not be read. Two things to check when it lands: that
the closing week still runs through `advanceSeasonWeek` (the judging must stay before
`advanceSeasonStage` in the same transaction), and that a scenario which ends or restarts a regular
season does not close its last week twice (the guard and the unique keys make it safe either way).

---

## R15. Idempotence and concurrency

**Decision**: nothing new is needed beyond what the keys give.

- Two closes of the same week: the season row is locked `for update` at the top of the transaction
  and the second one finds the season in `playoffs`; even a forced re-run writes nothing because
  `coach_firings` is unique on `(season_id, team_id)`, `league_news.dedupe_key` is unique and
  `career_employed_offers` is unique on `(career_id, season_id)`, all inserted with
  `onConflictDoNothing`.
- An answer and the season's completion: `answerEmployedOffer` locks the offer row and
  `completeEmployedOffer` updates it in the completing transaction, so one waits for the other and the
  loser sees `taken` or `expired`.
- Admin fast forward: `fastForwardWeek` goes through `advanceSeasonWeek`, so a waiting offer expires
  at the Super Bowl and a taken one moves; it never takes an offer.
