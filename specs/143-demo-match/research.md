# Research: Playable Demo Match With No Sign-up

Read on `9362f2d5` (`origin/main` at the time of the spec; `590e8d0b` is newer and touches no file
named here) in the worktree `.worktrees/red-143`. Paths: `W/` is `packages/website/`, `G/` is
`packages/website/game/`, `L/` is `packages/league/src/services/`, `T/` is `packages/tools/src/`.
Design source: none drawn yet (spec Design source); the plan follows the live screen and the
ranking layout.

Every choice below is the recommended option, settled with no open question (the owner asked for
it). Each lists what was not taken.

## R1. Running one snap with no database handle

**Decision**: a new `DemoGameFacade` in `L/demoGame/demoGameFacade.ts` extends
`BackgroundGameSimulationFacade` and passes it an inert database, `inertDatabase()`, a `Proxy` whose
every property read throws "The demo has no database". Each demo step builds a worker, sets
`worker.sink = createSnapSink(gameId)` and plays with the facade's own `playLivePlay` and
`playLiveOpeningKickoff`; the sink is never flushed, so its `play`, `game` and `complete` writes are
dropped. Five members of the facade go from `private` to `protected`: `playLivePlay`,
`playLiveOpeningKickoff`, `seedForChange`, `formatLivePlayResponse`, `formatLiveGameState`. The
subclass has three public methods: `playOpeningKickoff`, `playOneSnap` and `finishQuarter`.

**Rationale**: every write in the snap path already goes through `worker.sink` when one is set
(`insertPlay`, `updateGameInDatabase`, `completeGame`: `backgroundGameSimulationFacade.ts` lines
1472 to 1510), because the live game batches them; the `db` argument that is passed around is only
a handle for those calls and for three `db != null` guards (the safety free kick at lines 1037 and
1106, the halftime kickoff at 1407) and `executeExtraPoint`'s `this.db` check (1208). A handle that
exists but throws on use passes the guards, so the tries after a touchdown and the free kick after a
safety are played as in a live game, and any write that escapes the sink fails loudly in a test
instead of writing. A null handle would skip the tries (line 1209) and throw in `playLivePlay`
(line 396). The demo reuses the live snap, so a rule fixed in the live game is fixed in the demo.

**Alternatives considered**:

- A public `executeDemoChange` on the facade: puts the demo's orchestration (build the worker,
  parse, cap) inside a 1708-line file; the plan keeps that file to visibility edits and the rule's
  reads.
- A null or `undefined` database: the tries and the free kicks are skipped or throw (above).
- Splitting the facade into "decide" and "write" first: the right long-term shape, but a refactor
  of the file every game runs on, outside this issue (constitution I).
- A copy of the snap logic in the demo: drifts from the live game.
- Composition (a class holding a facade): needs the same five members public.

## R2. The one-quarter end rule

**Decision**: an optional `regulationQuarters?: number` on `BackgroundGameWorker`, read through
`regulationQuartersOf(worker)` (`L/backgroundGameSimulation/regulationQuarters.ts`, default 4).
Only `DemoGameFacade` sets it, to 1, on the worker it builds for each step; it is never part of the
situation the browser sends. The places that hard-code the fourth quarter read it:

- `endsGameOrPeriod` (`overtimePeriods.ts` line 34): `quarter >= regulationQuartersOf(worker)`;
- `playsAnotherOvertime` (line 40): a game that is not in overtime and tied goes to overtime only
  when `regulationQuartersOf(worker) === 4`, so a demo tied after its quarter ends tied;
- `playLivePlay` (facade lines 418 and 428): `quarter < regulation` and `quarter >= regulation`;
- `executeKickoffAfterScore` (line 1372): `quarter >= regulation`, so a score on the last play kicks
  off to no one;
- `handleEndOfQuarter` (line 1397): `quarter >= regulation`, so quarter 1 never advances to 2.

**Rationale**: a touchdown on the last play runs `scoreTouchdown`, then `executeExtraPoint` (the
try), then `executeKickoffAfterScore`, which with `timeRemaining <= 0` returns before kicking off;
`endsGameOrPeriod` is then true and the game completes with the try counted (spec edge case, and
the spec asks the plan to confirm it against `scoreTouchdown`: confirmed). The field is optional and
undefined for every real game, so their quarter count and length do not change (FR-006), which the
existing `overtimePeriods` and seeded-game suites keep pinned.

**Alternatives considered**:

- A quarter length setting (900 s): the demo is shorter in quarters, not in minutes.
- Completing the game from outside the facade when quarter 1's clock reads 0: the facade would
  already have advanced to quarter 2 (and sent a tied game to overtime) before the wrapper looks.
- Ending it on the client: the server decides (constitution IV).
- A `gameLength` object on the worker: more shape than one number needs.

## R3. The seed, the game id and a snap answered twice

**Decision**: `startDemo` draws `demo-<crypto.randomUUID()>` on the server. That id is the demo's
seed: `seedOf(gameId, snap)` (FNV-1a of `<id>#<snap>`) seeds each snap through the facade's own
`seedForChange`, and `createWorker` seeds the worker's first RNG from the id. The snap number comes
from the browser (`nextSnap` of the last answer), defaulting to the situation's `playCount`. The
same situation and snap number give the same play (FR-011).

**Rationale**: `seedForChange` needs the game id and a number and nothing else; a second "seed"
field would be a second thing to forge and to keep in step. A prefix `demo-` and a UUID cannot
collide with a real game's UUID, and `demoSituationSchema` and the actions' input regex accept only
that shape.

**Alternatives considered**: a separate seed in the answer (more state for the browser to hold); an
id drawn when the page renders (the page is rendered under `cacheComponents`, where a random value
before request data is a build error, and a bot's page view would count as a start).

## R4. What the browser may send

**Decision**: `demoSituationSchema` (`L/demoGame/demoSituationSchema.ts`) wraps the existing
`situationSchema` fields with bounds and drops the fields a demo never has: quarter literal 1,
`isOvertime` false, no `overtimeState`, no `injuries`, no `seedVariation`; `timeRemaining` 0 to 900;
`down` 1 to 4; `distance` 1 to 100; `yardLine` 0 to 100; scores 0 to 200; `playCount` 0 to
`DEMO_MAX_SNAPS`; timeouts 0 to 3; strings at most 600 characters; `playersWithStats` at most 120
ids of at most 64 characters; the team stats' numbers -100000 to 100000 (a sack takes yards below zero; the facade test found it); `modifiers` and `lastHighlight`
at most 8 KB serialised each. Anything else is `invalid_input` and no engine runs (FR-020). A
situation with `isCompleted` true parses and is answered `game_over`.

**Rationale**: `situationSchema` types numbers as `z.number()` and objects as `isObject`, so a
forged `timeRemaining: 1e9` or a 5 MB `lastHighlight` would parse. The bounds are a copy of what the
engine can produce in one quarter, with room, and they make the forged-state risk a bounded one:
the spec accepts that a forged state only changes the forger's own demo.

**Alternatives considered**: signing the state with an HMAC (the spec rejects it; the IP budget
bounds the cost); using `situationSchema` as it is (no bounds); a stricter exact-shape check of
every engine field (breaks when the engine adds a field).

## R5. Where a start is counted

**Decision**: a fourth action, `startDemo`, is the first server step: it checks the gate, takes one
start from the address, draws the id and answers `{ gameId, situation }`, the situation before the
kickoff (`initialDemoSituation`). The page's client calls it once on mount and mounts the live game
only after it answers. A refused start (limit, closed) shows `DemoNotice` and mounts nothing.
`demo_started` is sent when it answers ok.

**Rationale**: the spec's three steps (kickoff, snap, rest of the quarter) leave a refused start with
nowhere to be shown: `proceedToKickoff` falls back to a locally drawn kickoff when the server
refuses (`useGameEngine.ts` line 511), which would start a game the server will not play. Counting
at the first step, before the live screen exists, avoids that, gives the browser its initial
situation (the steps all take one) and keeps a page view by a bot from costing a start. A start
that fails after `startDemo` (the kickoff step erroring) falls back as a real game does: the first
snap from the initial situation kicks off on the server (`playLivePlay` does it when
`playCount === 0`).

**Alternatives considered**: counting at the kickoff step (the refusal reaches the engine's local
fallback); counting at page render (above); the initial situation built in the browser (the engine
is server-only).

## R6. The limits

**Decision**: `G/server/demo/demoLimits.ts` keeps two in-memory maps keyed by address, each entry a
count and a reset time one hour on: starts (10 an hour) and snaps (600 an hour, R19). `takeStart`
refuses the 11th; `takeSnaps(address, n)` charges `n`; `snapsLeft(address)` is read before a step.
A snap step charges 1 after it runs, the rest-of-the-quarter step charges the plays it played, and a
step with nothing left refuses before any engine runs. The cap per demo is `DEMO_MAX_SNAPS` (120),
checked against both `situation.playCount` and the snap number. Expired entries are dropped when a
start comes in, with no timer. In development the numbers are ten times larger, as `rateLimit.ts`
relaxes its own.

**Rationale**: `checkRateLimit` counts one per call and cannot charge a 40-play finish; it also
starts a `setInterval` when imported and has other defaults. The spec's own wording allows the
request headers instead (FR-018). In-memory per instance is the spec's choice (FR-021).

**Alternatives considered**: `checkRateLimit` for starts and a new counter for snaps (two
semantics for one limit); a shared store (the spec rules it out: the demo writes nothing); CAPTCHA
(lowers conversion on the page that exists to convert).

## R7. The visitor's address

**Decision**: `demoClientAddress()` reads `headers()` and passes them to `getClientIdentifier` by
building a `Request` (`new Request('http://demo.invalid', { headers: await headers() })`). With no
forwarded header (a local run, a test) the identifier is `unknown`, one shared bucket.

**Rationale**: `getClientIdentifier` takes a `Request`; the file stays as it is. On Vercel the
platform sets `x-forwarded-for`, as `app/api/signup/route.ts` already relies on.

**Alternatives considered**: a new function that takes headers (a change to `rateLimit.ts` for no
other caller); reading the header directly (a second place that knows the header order).

## R8. The flag, its read and the admin bypass

**Decision**: a data-only migration `<ts>_demo_feature_flag.sql` inserts `('demo', false)` with
`ON CONFLICT ("key") DO NOTHING`, written like `20261025120000_auth_provider_flags.sql` (a file that
changes no schema needs no drizzle-kit journal; `docs/DATABASE_MIGRATIONS.md`). The timestamp is
newer than main's newest at the time of writing. `W/lib/demoAvailability.ts` is a copy of
`gameAvailability.ts` for the `demo` key (15 s cache, 2 s read limit, last answer kept on a failed
read, `forgetDemoAvailability`). `demoGate()` is open when the flag is on, or when it is off and
`verifyAdmin()` finds an admin: the session is read only when the flag is off. The page answers
`notFound()` when the gate is closed; every action answers `game_closed` with the Portuguese
message. `setFeatureFlag` forgets both answers; `flagLabels.ts` gains `demo`.

**Rationale**: the demo must be open while the game is closed and the other way round, so it cannot
reuse `gameAvailability`'s key; parametrising that file would touch the proxy's hot path for a
second reader. The spec's "admins see the demo while it is off" needs the session only in the
closed case, so an open demo never reads one (FR-001).

**Amended**: `proxy.ts` matches `/demo` too, and answers a closed demo with a true 404 to a visitor
without a session, as it does for `/admin`: the page's own `notFound()` streams after a 200. It reads
the `demo` flag only, never `game`. A demo step (`next-action`) always passes, because the step itself
answers `game_closed` with the message the screen shows (spec Edge Cases), and an unknown-action
answer would reload the page into the 404 instead. A visitor with a session also passes, and the page
checks the admin list.

**Alternatives considered**: one generic flag reader (a refactor of `gameAvailability.ts`); a
build-time switch (cannot close the page fast); checking the flag in the proxy for the steps too (they
already check it, and the closed message would be lost).

## R9. The two teams and their rosters

**Decision**: `yarn db:demo-match` (`T/db/demoMatch/exportDemoMatch.ts`, `buildDemoMatch.ts`) opens
`createTestDatabase()` (PGlite built from `supabase/migrations`), finds the base season (the
`seasons` row with no career, newest year), and calls `buildDemoRosters` (`L/demoGame/`) for
`team-kc` (home) and `team-phi` (away): `loadWeekRosters`, the two team rows replaced by city-only
copies, `assignRosters`, `rostersOf`. It writes two files to `G/server/demo/data/`:

- `demoTeams.json`: `{ homeTeam, awayTeam, stadium }` in the shape of `TeamInfo` and the page's
  stadium: id, `name` equal to the city, `city`, the abbreviation from `CITY_ONLY_TEAMS` (`KCY`,
  `PHL`), the DB's colors, no `logoUrl`; the stadium is spec 057's made-up one from `demoTeams.ts`
  (`Heartland Field`, `Schuylkill Field`).
- `demoRosters.json`: the `LiveRosters` `rostersOf` writes (about two squads' attributes), with
  `teamName`, `teamCity` and `teamAbbreviation` of both squads and `homeTeamAbbreviation` and
  `awayTeamAbbreviation` set to the same city-only values, `calibration` absent (the server uses
  `DEFAULT_CALIBRATION`) and `drawInjuries` false.

Both are `.prettierignore`d (generated, compared byte for byte like `__snapshots__/*.json`).
`demoRostersSchema` (strict, `L/demoGame/`) parses `demoRosters.json` once when the facade module
loads.

**Rationale**: the live screen and the play-by-play print `team.name` and the abbreviation (the
scoreboard, `tacticalPrompts`, the descriptions); real nicknames, `KC` and `PHI`, and the real logo
would put real team marks on a public page, which specs 057 and 133 avoid, and FR-005 asks for the
city-only names. The made-up stadium is for the same reason (a real stadium name is a mark in
`findRealMarks`). The tools command reads no live database, so it needs no Docker and gives the same
file on every machine. The test (R20) fails when the file's shape stops matching what `rostersOf`
writes, and when a real mark is in it. A drift test (a rebuild compared with the committed file) was
left out: it would fail on every unrelated roster migration, and the spec accepts that frozen teams
drift (Assumptions).

**Alternatives considered**: reading the teams from the database on each request (a query a snap);
building the rosters at the first request (a database read on the server, and a cold-start cost);
keeping the DB's real names (marks); one JSON file (the page would load the rosters, hundreds of
kilobytes, to read two team names).

## R10. Keeping the engine out of the browser

**Decision**: three layers. (1) Every non-test file directly under `G/server/demo/` starts with `import 'server-only'`
(`demoFacade.ts`, `demoTeamsData.ts`, `demoLimits.ts`, `demoGate.ts`, `demoClientAddress.ts`,
`demoMessages.ts`); the four actions are
`'use server'` files, which the client bundle sees as RPC stubs. (2) `demoServerOnly.test.ts` reads
every file under `G/lib/demoGame/`, `G/screens/demoScreen/`, `G/components/demoHeader/`,
`G/hooks/useDemoStart/` and `W/app/demo/` and fails on an import of `@endzone/league`,
`@endzone/engine`, `@game/server/demo/` (other than the teams file's reader called from the page),
or a `.json` import; it also checks that every non-test file directly under `G/server/demo/`
starts with `server-only`.
(3) `yarn ci:local` builds the site from a clean copy of the commit; the quickstart greps the
build's static chunks for the engine's marker strings.

**Rationale**: `liveGameFacade.ts` and `playerAction.ts` already use `server-only`; the actions are
the only door a client file imports. The page (a Server Component) reads the small teams file
through `demoTeamsData.ts` and passes plain props to the client screen; the rosters file is read
only by `demoFacade.ts`.

**Alternatives considered**: a lint rule (a new rule for one feature); trusting `'use server'`
alone (a later client import of `demoFacade` would be caught only by the build).

## R11. The client seam

**Decision**: `G/lib/demoGame/demoGames.ts` is a registry like `watchedGames.ts`: `beginDemoGame(id,
situation, teams)` returns the function that ends it, `isDemoGame(id)`, `demoGameOf(id)`.
`useDemoStart` calls `beginDemoGame` in the `startDemo` answer's handler, before the live screen
mounts, and the screen's cleanup calls the returned function. The four seam files branch on
`isDemoGame(gameId)`:

- `requestSnap.ts`: `askDemoSnap` in place of `playSnap`, and none of `notePlayActivity` or
  `noteGameFinished`;
- `openingKickoff.ts`: `askDemoKickoff` in place of `kickoff`, and no `noteGameStarted`;
- `finishLiveGame.ts`: `askDemoFinish` in place of `finishGame`, and no `noteGameFinished`;
- `readLiveGame.ts`: `readDemoGame` in place of `readLiveState` (R12).

Each adapter calls its action with the situation the registry holds, stores the new situation, and
answers the same type the original action answers, minus `situation`. The seam's return types do
not change; the demo's refusals reach `executeBackendPlay` as `ActionFailure`s it already maps.

**Rationale**: `watchedGames.ts` is the precedent the spec names; `requestSnap.ts` and
`readLiveGame.ts` already branch on it, so the shape is known. A registry survives the engine's
re-renders and holds what the server no longer does. An id prefix test (`startsWith('demo-')`)
would be stateless but could not hold the situation.

**Alternatives considered**: a separate game provider for the demo (duplicates `useGameEngine`,
1000 lines); mocking the actions at module level for the page (no switch per game, breaks a signed
in player's real game in the same tab).

## R12. `readLiveGame` for a demo

**Decision**: `readDemoGame(id)` answers a `SavedLiveGame` from the registry: `gameState` and
`nextDown` from the last answer the browser got, `nextSnap`, `plays` mapped by `savedPlaysOf` from
every play and follow-up the browser was told (kept in the registry), `week: []`. It never calls the
server.

**Rationale**: the spec asks for it (FR-012). The engine reads a game back only after a refused snap
(`catchUpLiveGame`), which a demo's own steps never produce (they never answer `stale_snap`), so the
path is a safety net; it still has to answer the right type and not erase the log
(`reopenedGameState` replaces `plays`).

**Alternatives considered**: answering `null` (the engine then shows "This game moved on in another
window", wrong for a demo); a server read (the server holds nothing).

## R13. The end of the demo on screen

**Decision**: `LiveGameBroadcastProps` gains `demo?: { finalActions: (score) => ReactNode }`.
`LiveGameBroadcast` passes `finalActions` through `BroadcastOverlays` to `GameFinalModal`, which
renders it in place of the Continue button when present. With `demo` set the broadcast keeps Sim to
End (unlike `spectator`). The invite component is `finalActions` (R14). One condition is added in
`executePlayAsync.ts` (line 317): the browser opens quarter 2 at 0:00 only when `phase` is not
`game_over`.

**Rationale**: `spectator` replaces the advance button but also removes `onSimulateInstantly`
(`liveGameBroadcast.tsx` lines 70 to 77); the demo offers Sim to End (FR-007). The final already has
the score and the stats the visitor expects; only its button changes. The condition: a real game is
complete only in quarter 4 or later, so it never meets `quarter < 4` with a completed state; a demo
is complete in quarter 1. Without the guard the scoreboard of the final reads Q2 15:00. The new
`executePlayAsync` test (a completed quarter-1 answer keeps quarter 1 and 0:00) fails without it.
`quarterEnd.ts` already draws no "END OF Q1" for a game whose server quarter did not advance, so
the field shows FINAL.

**Alternatives considered**: reusing `spectator` with a new `canSimulate` flag (a second meaning for
one prop); a second final modal (duplicates the stats); a server answer that says quarter 4 (a lie
that breaks the line score).

## R14. The invite and "Jogar de novo"

**Decision**: `DemoInvite` (the `finalActions` of the demo screen) shows the invite text, a
`Link` to `gamePaths.demoSignup` (`/play/signup?utm_source=demo`) whose click sends
`demo_signup_clicked` with `sendInstantly`, and a "Jogar de novo" button that does
`window.location.assign(gamePaths.demo)`.

**Rationale**: a full reload drops the engine, the registry and the held situation, asks the gate
and `startDemo` again, and so counts against the start limit and re-checks the flag (US2 scenario 4).
`router.refresh()` would keep `LiveGameScreen`'s first props and not start over (the live screen
keeps the props it opened with).

**Alternatives considered**: resetting the engine in place (`useGameEngine` has a reset, but the
registry, the situation and the events would all need resetting too).

## R15. Silencing the live screen's events

**Decision**: `W/lib/analytics/demoMode.ts` keeps a module flag: `enterDemoMode()` returns the
function that leaves it; `isSilencedByDemo(event)` is true in demo mode for every event except
`$pageview`, `demo_started`, `demo_finished` and `demo_signup_clicked`. `trackEvent` returns early
when it is. `DemoScreen` enters demo mode in an effect and leaves it on unmount.
`demo_started` is sent by `useDemoStart` when `startDemo` answers ok; `demo_finished` by
`DemoInvite` when the final shows, once per game (a flag in the registry), with `home_score`,
`away_score` and `how` (`simulated` when `askDemoFinish` ran for the game, else `played`);
`demo_signup_clicked` by the invite's link.

**Rationale**: the live screen sends from six files (`useGameEngine.ts`, `useSketchReplay.ts`,
`pauseModal.tsx`, `playerStatsPanel.tsx`, `fieldPlayers.tsx`, `playSessionStore.ts`) and a later
event would be another file; an allow-list in the one function every event goes through is one
change, and real games' events are untouched because demo mode is on only while the demo screen is
mounted. `$pageview` stays so the funnel's first step exists.

**Alternatives considered**: editing each sender (six files, and the next event leaks); a `demo`
property on every live event (every existing chart would filter it, as the spec says); a React
context read by `trackEvent` (it is not a hook).

## R16. The charts

**Decision**: two charts appended to `RETENTION_FUNNEL_DASHBOARD`:
`demo_to_account` ("Da demo à conta criada": `$pageview` with `$pathname` `/demo`, `demo_started`,
`demo_finished`, `demo_signup_clicked`, `account_created`; 7 days; breakdown
`$session_entry_utm_source`) and `demo_how_it_ends` ("Como a demo termina": `demo_finished` by
`how`, bar value). The `$pageview` step uses the existing exact property filter.

**Rationale**: the spec names both; the builders (`funnelChart`, `trendsChart`) take them with no
change, and `existingDashboards.test.ts` does not lock this dashboard.

**Alternatives considered**: a new dashboard (the spec says the retention funnel one); three
separate funnels (the single funnel reads better with the drop at each step).

## R17. The route, the layout and the page

**Decision**: `W/app/demo/layout.tsx` is `app/ranking/layout.tsx` without `RankingHeader` and
`GameLeagueIdentity`: the `game-shell` div with the two fonts, `AccountOriginCapture`,
`PostHogProvider`, `PostHogPageView`, a `DemoHeader` (the wordmark linking to the site) and the
children in a `Suspense`. `W/app/demo/page.tsx` is a Server Component: it asks `demoGate()`, calls
`notFound()` when closed, and renders `DemoScreen` with the teams from `demoTeamsData.ts`. Metadata
is in Portuguese (`contracts/copy.md`), indexable, with an Open Graph title and description, and
the page is in no sitemap or link (FR-004). `GameShell`, `AuthProvider` and the play session
tracker are not mounted; the page does not read the session unless the flag is off.

**Rationale**: the ranking layout is the public precedent the spec names. `GameLeagueIdentity`
reads the league's names from the database, which the demo does not use (no live component reads
them, checked: `useLeagueIdentity` is not used under `liveGameUi/` or `gamePlay/`). The account
origin capture stays, as the ranking layout's does: a visitor who lands on `/demo?utm_source=itch`
keeps the origin if the capture is ever turned on, and it is a no-op while it is off.

**Alternatives considered**: `GameLayout` (mounts the session reads and `PlaySessionTracker`);
`noindex` (the page is meant to be shared and previewed).

## R18. How a refusal reaches the visitor

**Decision**: a refused `startDemo` (limit, closed) renders `DemoNotice`: the Portuguese message and
a "Tentar de novo" button (a reload). A refusal in the middle of a demo (the cap, the address's
snaps, the flag turned off, `invalid_input`) is an `ActionFailure` with the Portuguese `message`;
`executeBackendPlay` turns it into the live game's retry banner and the game stays paused. A step on
a completed game answers `game_over`.

**Rationale**: reuses the live game's "a failed request pauses the game with a retry, never with a
made-up play" (constitution IV) instead of a second error surface; the message is the only part the
demo adds. The banner's fixed English lines ("The next play could not be run", "Try again") are
the live screen's, which this issue does not translate (spec Clarifications).

**Alternatives considered**: a demo-only overlay for every refusal (more UI before the artboards
exist); letting the cap end the game with a fake final (the client invents a result).

## R19. The snap cap and the budgets, measured

**Decision**: `L/demoGame/demoQuarterLength.test.ts` plays 200 seeded demo quarters with the
computer calling every play (`'auto'`) through `DemoGameFacade` and records the snaps (the
kickoff plus each play) of each. It asserts `DEMO_QUARTER_SNAPS_P99` (in `demoGameLimits.ts`) is at
least the measured 99th percentile and `DEMO_MAX_SNAPS` is at least twice that, so a change to how
many plays a quarter takes fails the test and the numbers are moved on purpose. The starting values
are `DEMO_QUARTER_SNAPS_P99 = 60` and `DEMO_MAX_SNAPS = 120` (spec FR-019, "about 40 plays"); the
per-address budget is `DEMO_SNAPS_PER_ADDRESS = 600`, ten starts times the 99th percentile. T018
replaces them with the measured numbers: the cap is `max(120, ceil(p99 x 2))` rounded to 10, the
budget `starts x p99 x 1.2` rounded to 50.

**Rationale**: the spec asks for the numbers to come from a measured quarter (FR-018) and for a cap
"well above" a quarter and "below the cost of a loop"; a banded assertion is how the constitution
asks a statistical output to be tested (never an exact count).

**Alternatives considered**: fixed guesses (the spec rules them out); measuring in the browser (not
repeatable).

## R20. Test strategy

**Decision**:

- **League** (no database for the demo, PGlite only to build rosters): the quarter rule, the
  facade, the end of the quarter (clock, touchdown on the last play and its try, tie, a
  four-quarter game unchanged), the situation and rosters schemas, the measured quarter. The
  rosters come from `buildDemoRosters` on `createTestDatabase()`, the same function the tools
  command uses.
- **Tools**: the migration (the row exists, off), the command's output (home and away, city-only,
  no real mark, no logo, passes `demoRostersSchema`).
- **Website server project**: the four actions on a whole quarter with no row written (count rows of
  every table before and after, and a query counter at 0), the limits, the gate (flag, admin), a
  bad situation, a new account's `guided_game`, `setFeatureFlag`, the engine-stays-on-the-server
  scan.
- **Website game project**: the registry, the adapters, the four seam files (demo and not demo, the
  notes not called), the guard in `executePlayAsync`, the demo screen on the real live game
  (`LiveGameBroadcast` with a scripted fake of the four actions, jsdom, fake timers), the invite,
  the final's slot.
- **Website site project**: the page, the layout, the proxy matcher, demo mode, the catalog and the
  charts.
- Every test fails with its change reverted (`quickstart.md` 2).

**Rationale**: the demo screen test needs the real broadcast on a fake server, as
`renderGuidedLiveGame` does for the guided game; the real engine runs in the league and server
tests, where it belongs.

**Alternatives considered**: the real engine in the jsdom tests (slow and not what the screen test
checks); Playwright (the repository's e2e is not part of the gates).

## R21. The design artboards

**Decision**: the plan goes on with the live screen as the reference (spec, Session 2026-12-05).
`tasks.md` T072 is an owner-side task: the four artboards of the spec's Design source are drawn on
the "Redzone Boss Admin" canvas when it is reachable, before the browser check; T073 compares the
running app with them and lists each difference as intentional or a gap, filling the "Prototype
deviations" table in `plan.md`. A difference the boards bring is a change to the build.

**Rationale**: the spec says so; nothing in the build depends on a board before the browser check,
because the demo reuses the live screen and adds three small pieces.

**Alternatives considered**: waiting for the boards (the owner answered to continue).

## R22. Documentation

**Decision**: `CLAUDE.md` gains `yarn db:demo-match` in the command list and one line in the admin
and flags text about the `demo` flag; `docs/DATABASE_MIGRATIONS.md` needs none (the migration is
data only, like the provider flags).

**Rationale**: the command and the flag are what the next person looks up first.

**Alternatives considered**: a new doc (the quickstart already holds the steps).

## R23. Behaviours of the live snap the demo inherits

**Decision**: nothing is changed for these; each is pinned by a test or named in the quickstart.

- **A safety on the last play**: the free kick (`applyKickoff`) runs with the clock at 0 as it does
  in a fourth quarter today (`clockAfter` never goes below 0), then the game completes; the answer
  carries a kickoff follow-up after the score, as a real game's final does. A league test pins that
  it completes in quarter 1.
- **Timeouts and the end-of-half logic**: they key on quarter 2 and 4; with one quarter the
  opponent never spikes or kneels, so the last minute plays like a first-quarter minute.
- **The first snap kicks off by itself** when `playCount` is 0 and nobody kicked off
  (`playLivePlay` line 403): the fallback after a failed kickoff step (R5).
- **Injuries**: `drawInjuries` is false (a base-season game), so no injury and no roster change.
- **Overtime** never starts (R2).

## R24. Decisions taken while building

Recommended option each time, settled with no open question.

- **Team stats are not non-negative.** `demoSituationSchema` bounds the team stats from -100000 to
  100000: a sack takes passing yards below zero, and the facade test found it. R4 and data-model
  section 2 say so. Not taken: 0 to 100000 as first written (it refused a real situation).
- **The answer's situation is parsed.** `demoSituationOf` runs the schema over what the facade hands
  back, so the type the actions answer is the type the next step accepts and an out-of-bounds state
  fails where it is made. Not taken: a cast (it would only move the failure to the next step).
- **A step copies its input.** `openDemoWorker` clones the situation and the rosters: the play
  changes the worker's stats and squads in place, and a retry of the same step must answer the same
  (revert row `x17`).
- **`DemoTeamsFile` is a client-safe type** in `G/lib/demoGame/types.ts`, derived from the action
  types, and the demo's client files import no league module even for a type (`demoServerOnly.test.ts`
  scans every import). `demoCopy.ts` holds the one sentence a browser file needs (`DEMO_INVALID_TEXT`);
  `demoMessages.ts` stays server-only.
- **`trackEvent` takes `(undefined, { sendInstantly: true })` for an event with no properties.**
  `demo_signup_clicked` has none and must go at once (events.md); `TrackArguments` allowed the option
  only after properties. The `@ts-expect-error` cases of `trackEvent.test.ts` still hold.
- **Small helpers the tasks did not name**, each needed by more than one file: `baseSeasonId` (league,
  the base season's id for the rosters and the tools command), `demoSituationOf`, `demoInputs.ts`
  and `guardDemoStep.ts` (the actions' schemas and the cap/budget guard, since a `'use server'` file
  exports only async functions), `testRequestAddress.ts` (a settable address for `next/headers`),
  `rowCountsForTest.ts` (league testing), `demoServerAnswers.ts` and `renderDemoScreen.tsx` (the
  double's answers and the screen's render). `demoScreenEvents.test.tsx` is a second test file
  beside `demoScreen.test.tsx` because the events test needs the real `trackEvent` and the screen
  test mocks it for the whole file.
- **The invite shows no score line of its own.** The final modal above it already prints the score
  and both teams; T049's "the score's context" has nothing to add.
- **The gate was built with the page.** T057 and T063 (the page's gate) are in `page.test.tsx` and
  `page.tsx` from the start, since the page's first test needed a gate to mock; its revert row is
  `l6`.
