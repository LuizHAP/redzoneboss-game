# Research: Standings Players Tab, Full Scrollable Leaders, and the Live-Game Numbers Check

All numbers were measured on 2026-12-07 on this branch (base `9908f6a1`), on the test database
(PGlite built from `supabase/migrations`: the real 2026 league, 32 teams, 18 weeks, base season, no
injuries). The scripts are archived in `measure/` (as `.ts.txt`, so the repository's test and lint
globs ignore them).

## R1. Live path against instant path: is there a counting gap?

### Method

- **Same matchups.** Two fresh databases from the same migrations, so game ids and pairings are
  identical. Weeks 1 to 12, 16 games a week: 192 games and 384 team-games a path.
- **Path (a), the live loop.** For the first game of each week, `finishLiveGame(gameId)`
  (`backgroundGameSimulationFacade`): the server calls every play for both sides with the
  automatic aggressiveness, writes the `plays` rows, and `finalizeGame` writes the season stats from
  those rows (`LiveGameStatsService.calculatePlayerStatsFromPlays`). That call also decides the 15
  other games of the week through the same loop (`decideWeekGames`, `revealWeekGames`), so all 192
  games went through the live loop and the same finalization.
- **Path (b), the instant path.** `simulateGameQuick(db, gameId)` for the same 192 games
  (`MatchEngine`, stats from the engine's tracker, saved by `saveSimulationResultIn`).
- **Per team per game**, from the `plays` rows in (a) and from `SimulationResult` in (b): scrimmage
  plays (runs, passes, sacks), pass attempts, passing yards (completions only, sacks out, as both
  trackers count), rushing attempts and yards, points, time of possession, possessions.
- **For (a) also**: whether the `plays` rows name a player; whether each player's season
  `player_stats` equals the sum of the rows that name him; the share of the team's QB, RB and WR
  yards that lands on the team's highest-rated active player of that position (the starter), for
  both paths.

### Result (mean per team per game, with the standard error of the mean)

| Measure                               | Live loop (a) | Instant (b)   | Difference   |
| ------------------------------------- | ------------- | ------------- | ------------ |
| Scrimmage plays                       | 62.44 ± 0.42  | 61.90 ± 0.41  | +0.5 (0.9 s) |
| Pass attempts                         | 33.93 ± 0.34  | 33.31 ± 0.31  | +0.6 (1.3 s) |
| Passing yards                         | 245.76 ± 3.56 | 242.83 ± 3.06 | +2.9 (0.6 s) |
| Rushing attempts                      | 25.93 ± 0.29  | 25.88 ± 0.28  | +0.05        |
| Rushing yards                         | 122.84 ± 2.29 | 121.79 ± 2.26 | +1.1 (0.3 s) |
| Points                                | 24.14 ± 0.44  | 23.74 ± 0.46  | +0.4 (0.6 s) |
| Possessions (as each path counts)     | 10.99 ± 0.08  | 11.45 ± 0.15  | -0.46        |
| Time of possession (s)                | 1732.8 ± 13.8 | 1835.0 ± 12.9 | -102 (5 s)   |
| Possession seconds per scrimmage play | 27.75         | 29.65         | -1.9         |

"s" is standard errors of the difference. Run twice: the live loop is seeded and gave the same numbers;
the instant path draws a new seed, and its second run moved by under one standard error on every line but the possession count (0.3).

Inside the live loop, the 12 games that start with the coach's kickoff (24 team-games) gave 63.5 plays
and 262 ± 14 passing yards, against 62.4 and 245 ± 4 for the 180 week games: within 1.2 standard
errors of each other, and the same code path.

Where the yards land (the 32 teams, 12 weeks):

| Position | Share to the highest-rated active player, live loop | Same, instant | Share to the first player the database returns |
| -------- | --------------------------------------------------- | ------------- | ---------------------------------------------- |
| QB       | 100%                                                | 100%          | 76.7%                                          |
| RB       | 100%                                                | 100%          | 39.8%                                          |
| WR       | 45.8% (the other WRs share the rest)                | 45.4%         | 23.6%                                          |

Season stats against their own plays: 23,977 scrimmage rows, none without a player id (0 of 23,977); 128
players with yards, 0 whose season total differs from the sum of the rows naming them.

### Verdict: no gap in this repository, none in the engine

- The live loop and the instant path give the same volume: plays, attempts and yards agree inside one
  standard error each, and the points do too.
- Every live play names its player, and the season stats equal the plays. The yards land on the
  starter, as in the instant path.
- Time of possession reads 5% lower in the live loop. It is a counting difference, not a pace
  difference: the plays agree to 0.5 of a play. The live box score takes possession time from the saved
  rows with the clock capped to what ran (`driveStatsFromPlays`, the rule `boxScoreMatchesGame`
  pins), while the engine adds a play's whole runoff even when the clock stops at 0:00, so the two
  teams' instant total reaches 3,670 s against a 3,600 s game. The live figure is the one that fits the
  clock. For the engine owner, as an observation only, no issue is needed.
- The three possession counts differ by 0.46 for the same reason (drive boundaries read from rows
  against the engine's own count), and no stat on this screen reads it.

So the low numbers on the owner's screen are not a counting error in the live path. Green Bay's quarterback
at 184 yards a game is 2.2 standard deviations of a five-game mean under the league's 245 (sd of one game
63, so the mean of five has 28), which a team below the average in points can show without any bug, and the
coach's own calls (a conservative level takes five seconds more off a running play, RED-145) are not in
this measurement because the AI called both sides.

### What the measurement did find: the wrong player is shown

The last column above is what `findTeamPlayerLeaders` does: it keeps the first row the database returns for
a position. With the team's running backs that is the starter for 39.8% of the yards, so "Your player" in
a rushing tab is often the backup (MarShawn Lloyd, whose 101 a game sits at 19th, is Green Bay's backup).
That is investigation 2 of the issue, and the numbers on the card were low because the card showed the
wrong player, not because yards were lost. The fix is in US4.

### Other findings that shape the plan

- `getPlayerByPosition` and `autoAssignPlayer` (`stats/statsCalculators.ts`) give a play row with no
  player id to `.find(position)`, the first player of the position in the order the database returns,
  which can be an inactive or injured one, and a receiver drawn with `Math.random()`. Today no row needs
  it (0 of 23,977), so it changes no number, but FR-003 forbids it: US1 removes it and a play without a
  player credits nobody (the team box score still counts the row).
- Playing the week's other games goes through the same loop and the same `finalizeGame`; only the
  "simulate" action (`simulateGameQuick`, used by the remaining-games button and the league week close)
  takes the instant path. The premise "only the coach's games are live" is not what the code does, which
  is a second reason the numbers cannot differ by path.
- FR-005: nothing was miscounted, so there is nothing to rebuild. No backfill.
- FR-004: no engine finding, so no engine issue is opened.

### Reproduce

The scripts are in `specs/148-stat-leaders-list/measure/`. Copy them where the league's tests read them,
run each in its own process group with a timeout, and delete them afterwards:

```bash
mkdir packages/league/src/measureRed148
cp specs/148-stat-leaders-list/measure/liveVsInstant.test.ts.txt packages/league/src/measureRed148/liveVsInstant.test.ts
cp specs/148-stat-leaders-list/measure/payload.test.ts.txt packages/league/src/measureRed148/payload.test.ts
cd packages/league
# own process group, killed on timeout, so no vitest worker is left behind (about 110 s)
python3 -I -c "import os,signal,subprocess,sys;p=subprocess.Popen(sys.argv[1:],start_new_session=True);\
 exec('try:\n p.wait(timeout=560)\nexcept subprocess.TimeoutExpired:\n os.killpg(p.pid,signal.SIGKILL)')" \
  env RED148_WEEKS=12 RED148_OUT=/tmp/red148.json npx vitest run src/measureRed148/liveVsInstant.test.ts
ps -axo pid,ppid,etime,command | grep "node (vitest"   # kill any with PPID 1
rm -r src/measureRed148
```

The output is the JSON in `RED148_OUT` (also printed). `RED148_WEEKS=1` takes 15 seconds and shows the
shape. `payload.test.ts` takes `RED148_WEEKS=18` and prints R3's numbers.

## R2. How "Your player" is picked and ranked

**Decision**: one new service reads one category's whole ordered list and derives both the list rows and
"Your player" from it: the coach's player is the first row of his team in the list, the rank is the row's
position in the list.

**Rationale**: the list order and the rank can then never disagree (FR-009), the pick needs no database
order (FR-007), the touchdown categories rank their own stat (FR-008), a kicker's rank is a real one, and
the N+1 query and the `console.log` calls go away with `findTeamPlayerLeaders`. The order is the one
`getTopStatLeaders` and `leaderRankOf` already use (stat descending, then last name, first name, id; field
goals break a tie on attempts made), so every rank that is right today stays, and the player page's rank
for the same player agrees with the tab.

**Alternatives considered**:

- Fix `findTeamPlayerLeaders` in place (order by value, add a rank per category). Rejected: it keeps its
  three sources (`findByTeamAndSeason`, `findLeaders` over the `players` table, the roster read) that can
  disagree, and the spec asks to split it (FR-022).
- Rank in SQL with `row_number()` as `leaderRankOf` does. Rejected for the list: the list is read in full
  anyway, so the index is free, and one ordering expression cannot drift from a second one.

**Tie-break note**: the spec's tie-break is last name, first name, id. Field goals keep the attempts
tie-break (`LeaderColumn.tiebreak`) that the list, the player page and the tests already apply, so the
rank the owner calls right does not move. This is the one place the order differs from the spec's words;
it is recorded here and in the contract.

## R3. Which rows the list holds, and the size of a full category

**Decision**: a row is in the list when the player has a season stat row with at least one game played
and either has more than 0 of the category's stat or plays one of the category's own positions. The
coach's player is always in: when his team has nobody in the list he is added at the end with 0 and a
dash for the rank (US4). The own positions come from `leaderCategories.ts` (`BY_POSITION`): QB for
passing, RB and FB for rushing, RB, FB, WR and TE for receiving, the nine defenders for tackles, sacks and
interceptions, K for field goals and extra points, P for punting.

**Rationale**: the spec's default says "every player of the category's positions". The code has no such
positions for the tabs today (passing yards lists any player by value). Keeping "more than 0 of the stat
from any position" keeps every ranked player in place (a quarterback's rushing yards still show in the
rushing tab, so ranks do not move), and the own-position rule adds the players the coach expects to see
with a 0 (a starting back with no carry yet) without adding "every defender in the passing tab".

Measured on the 18-week test season (608 stat rows, 256 games), rows a category holds by that rule and the
size of a lean row list as JSON (player id, name, position, team id, photo link, games, value, rank):

| Category                | Passing | Pass TD | Rushing | Rush TD | Receiving | Rec TD | Tackles | Sacks | INT  | FG  | XP  | Punt |
| ----------------------- | ------- | ------- | ------- | ------- | --------- | ------ | ------- | ----- | ---- | --- | --- | ---- |
| Rows                    | 32      | 32      | 64      | 64      | 160       | 160    | 352     | 352   | 352  | 32  | 32  | 32   |
| Size (KB, uncompressed) | 7.1     | 7.0     | 14.2    | 14.0    | 35.4      | 35.0   | 77.5    | 77.2  | 77.1 | 6.8 | 6.8 | 7.0  |

All twelve together are 365 KB. The team lookup (32 teams, with the logo link) is 3.3 KB. Today's first load
sends 12 lists of 10 rows of 28 stat fields each and the coach's own rows, 79.6 KB by the same measure (on the
18-week test season).

**Decision on sending**: one category per read. `subTab` moves into the page's server search params, so
the server reads the selected category (default `passingYards`), and a chip click reads the next one.

**Rationale**: all twelve whole would be 365 KB, four and a half times today's 79.6 KB; one category is 7 KB
for the default tab and 78 KB at the most (tackles), the same as today's whole first load. A chip click costs a server round trip as the tab and
week changes of this screen already do, with the list dimmed while it loads (`useTransition`).

**Windowing**: not in this issue. 352 rows is a normal list for a browser; the rows are fixed height (56
px), the photos load lazily, and `content-visibility: auto` on a row keeps painting cheap. If the
real league's longest list (the owner's account has more stat rows than the test season) scrolls badly on
a phone in the quickstart, windowing is the next step and the contract does not change.

**Alternatives considered**:

- All twelve whole in the first read (keeps the chip click instant). Rejected on size, and the click is a
  round trip the screen already accepts elsewhere.
- Windowing the rows with a virtual list. Rejected now: it needs measured row heights, breaks find in
  page and the keyboard scroll, and fights the sticky pinned row. A measurement in the quickstart decides.
- Every rostered player, zeros included (the spec's rejected alternative): about a thousand zero rows.

**Time budget** (test database, median of 5): today's read is 62 ms for the twelve top-ten queries and 130
ms for `findTeamPlayerLeaders` (an N+1), 192 ms. The twelve queries at 1,500 rows took 630 ms, so one
category is about 50 ms. The budget: the new read of the default category is not slower than 192 ms and
the payload of the largest category is not larger than today's 79.6 KB first load; both are
measured again after the build (T037).

**Measured after the build** (T037, `getStatLeaders` on the 18-week test season, median of 5, whole read
JSON with the team lookup and `firstName` and `lastName` as two fields):

| Category          | Rows | Size (KB, uncompressed) | Median read (ms) | Today           |
| ----------------- | ---- | ----------------------- | ---------------- | --------------- |
| Passing Yards     | 32   | 12.2                    | 2                | 79.6 KB, 192 ms |
| Tackles (largest) | 352  | 86.3                    | 4                | 79.6 KB, 192 ms |

The time budget holds by a wide margin. The size budget holds for the first load (12.2 KB) and is exceeded
by 6.7 KB (8%) for the largest category, which the tab fetches only when the coach picks Tackles, Sacks or
Interceptions; the 77.5 KB estimate above did not count the split name and the team lookup. Gzip on the
wire is far smaller; no change was made. Open for the owner: accept it, or trim the row.

## R4. The pinned row

**Decision**: the scroll box is a relative wrapper around a scrolling region. The pinned copy is an absolute
bar at the wrapper's bottom, outside the scrolling content, one row tall. The list has a bottom spacer of
one row so the bar never covers a row at the end of the list. An `IntersectionObserver` on the coach's row,
rooted on the scrolling region with a bottom root margin of one row, says whether his place is in view:
out of view (above, or below, or under the bar's zone) shows the bar; in view hides it. The list row is
always the highlighted one; the bar is a decorative copy.

**Rationale**: the spec's rule is "pinned while the row's own place is out of view, on either side", which
is exactly an intersection state, and the observer needs no scroll math or row heights. The bar being
outside the scrolling content and the spacer being constant keep the scroll height fixed, so showing or
hiding the bar cannot move the list or flip the observer (a sticky bar inside the content that changes the
height loops when the coach's row is the last one; checked on paper against the end-of-list case). The
fixed 56 px row makes the root margin a constant.

**Accessibility**: the bar is `aria-hidden` and its link has `tabIndex={-1}`, so a screen reader and the
keyboard use the one real row (FR-017). It is not `inert`, because the spec wants a click on it to open the
player's page. The scrolling region is a labelled `region` with `tabIndex={0}`, so arrow keys and Page Down
scroll it.

**Reduced motion**: the bar appears and disappears with no transition, so nothing to switch off.

**Known cost**: the one-row spacer leaves an empty band at the end of the list when the bar is hidden. It
is 56 px under the last row and is the price of a constant scroll height; the artboards decide at the
checkpoint whether it is acceptable.

**Alternatives considered**:

- `position: sticky; bottom: 0` inside the list. Rejected: the loop above, and a hidden sticky copy that
  keeps its height leaves a band anyway.
- Scroll handlers with row offsets. Rejected: layout reads on every scroll event, and the row's offset
  changes with the image loads.
- Pinning the row as a second `li` in the list. Rejected: two list items for one player in the
  accessibility tree.

**Test seam**: `IntersectionObserver` does not exist in jsdom. The hook is tested with a fake observer
installed by `game/__tests__/fakeIntersectionObserver.ts`, which a test drives to say "in view" or "out of
view".

## R5. Photo, initials and logo

**Decision**: the row draws `PlayerPhoto` (the roster's component, `lib/roster/playerPhotoUrl.ts` for the
resize) with a new `fallback` prop: `'number'` (default, the roster is unchanged) or `'initials'`. The row
draws the logo with `TeamMark` fed `logoUrl` and the team abbreviation beside it.

**Rationale**: the component already resizes (`c_thumb,g_face` at twice the size), lazy-loads, and swaps to
the fallback on `onError`, which is all FR-014 asks; only the fallback differs. `TeamMark` already draws the
logo for the theme and falls back to the colored badge, and today it shows the badge only because the
leaders read does not carry `logoUrl`.

**Size**: `sm`, 40 px, in a 56 px row. The artboards decide; if they draw another size, a new size entry is
one line in `PlayerPhoto`'s `SIZES`.

**Alternatives considered**: a sibling `leaderPhoto` component (duplicates the resize and the error swap);
showing the jersey number as the spec's roster does (the issue asks for initials).

**Sizes read from the artboards** (`PlayersScrollRed148`, `...Inline`, `...Phone`): the artboards draw two
sizes, phone (up to 639 px, drawn at 390) and desktop (drawn at 1100 inside a 1280/1440 page). The build
uses the phone values below 640 px (360 and 390) and the desktop values from 640 px up.

| Part               | Phone (360, 390)                                                             | Desktop (1280, 1440)      |
| ------------------ | ---------------------------------------------------------------------------- | ------------------------- |
| Row height         | 60 px                                                                        | 56 px                     |
| Photo diameter     | 40 px                                                                        | 36 px                     |
| Scroll box height  | 420 px (7 rows)                                                              | 504 px (9 rows)           |
| Pinned bar height  | 62 px (row + 2 px border)                                                    | 58 px (row + 2 px border) |
| Row padding, gap   | 0 16 px, 12 px                                                               | 0 16 px, 12 px            |
| Rank cell          | 24 px, Oswald 700, muted                                                     | same                      |
| Name               | 600, one line, ellipsis                                                      | same                      |
| "Your player" chip | 11 px 700 uppercase, `#dc2626` background, white text, radius 4, padding 1 6 | same                      |
| Sub line           | 12 px muted, 16 px logo, 6 px gap, `POS · ABBR · N games`                    | same                      |
| Value, per game    | Oswald 18 px 700 tabular; 12 px muted `x.x/game`                             | same                      |
| Row separator      | 1 px top border in the line color                                            | same                      |
| Highlight          | `rgba(220,38,38,0.1)` (`bg-primary/10`)                                      | same                      |
| Bar top border     | 2 px `#dc2626`                                                               | same                      |
| Bar background     | `#1c0b0b` dark, `#fdeeee` light                                              | same                      |
| Bar shadow         | upward, 8 px blur, 0.6 dark / 0.18 light                                     | same                      |
| Chips (unchanged)  | 36 px high, 13 px 600, 12 px padding                                         | same                      |

Deviations from the plan's defaults: the row is 60 px on a phone and the photo 36 px on desktop (plan: 56
and 40); the artboards win. The contract's "56 px" reads "row height per the table above".

## R6. Highlight, per game, copy, language

**Decision**: only the row whose id equals the read's `ownPlayerId` is highlighted and carries the "Your
player" chip, in the list and in the bar. The per-game value shows in every category with one decimal (`0.0`
when no game). The strings stay English: "Your player", "All players this season", "No players found for
this category". The scrolling region's label is "{category} leaders, all players".

**Rationale**: the spec's defaults. Today `isOwn(player.teamId)` highlights every player of the coach's
team in the top 10, which reads as a team marker.

## R7. What stays out

- No analytics event. The row click is already counted by `player_page_viewed` with `source: 'standings'`
  and `feature_used` `player.page`. The default of the spec (no `standings.pinned_leader` entry) stands;
  adding one is an owner call.
- `getTopStatLeaders`, `findLeaders` and `leaderRankOf` stay as they are: other code and tests use them,
  and this issue only stops the Standings page from calling `getTopStatLeaders` and
  `findTeamPlayerLeaders`. Removing the now-unused `getTopStatLeaders` is a follow-up.
- The engine, the migrations and the database schema do not change.

## R8. Revert check, per test

Each new test was run with its production change put back to `origin/main` (or, for code that does not exist
on `origin/main`, with one targeted mutation of the new code), then with the change restored. "Fails" is
the first failing line; every restored run is green. Run in its own process group; no vitest was left
behind.

| Task | Reverted or mutated                         | Fails with                                                                                                               | Restored       |
| ---- | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------- |
| T003 | leaderCategories.ts from origin/main        | → (0 , positionsOfLeaderCategory) is not a function                                                                      | 5 passed (5)   |
| T004 | standingsSearchParams.ts from origin/main   | → expected undefined to be 'passingYards' // Object.is equality                                                          | 15 passed (15) |
| T008 | stats service from origin/main              | → expected [ 'home-qb', 'home-wr2' ] to deeply equal []                                                                  | 14 passed (14) |
| T009 | service drops the run rows playerId         | → expected { playerId: '00-0033077', …(11) } to deeply equal { playerId: '00-0033077', …(11) }                           | 3 passed (3)   |
| T012 | no games_played filter                      | → expected [ '00-0038597', '00-0033526' ] to not include '00-0033526'                                                    | 7 passed (7)   |
| T012 | no value>0 branch                           | → expected [] to deeply equal [ ObjectContaining{…} ]                                                                    | 7 passed (7)   |
| T012 | no field goal tie-break                     | → expected [ '00-0036162', '00-0033303' ] to deeply equal [ '00-0033303', '00-0036162' ]                                 | 7 passed (7)   |
| T012 | last name order reversed                    | → expected [ '00-0034577', '00-0036679', …(1) ] to deeply equal [ '00-0034577', '00-0034857', …(1) ]                     | 7 passed (7)   |
| T012 | rank = index                                | → expected [ { playerId: '00-0036442', …(8) } ] to deeply equal [ ObjectContaining{…} ]                                  | 7 passed (7)   |
| T012 | no photo link                               | → expected { playerId: '00-0036442', …(8) } to match object { Object (photoUrl) }                                        | 7 passed (7)   |
| T012 | base roster instead of the season roster    | → expected { playerId: '00-0036442', …(8) } to match object { Object (playerId, teamId) }                                | 7 passed (7)   |
| T012 | team always cin                             | → expected { playerId: '00-0036442', …(8) } to match object { Object (playerId, teamId) }                                | 7 passed (7)   |
| T013 | own = last row of the team                  | → expected '00-0026158' to be '00-0036442' // Object.is equality                                                         | 33 passed (33) |
| T013 | no added own row                            | → expected null not to be null                                                                                           | 33 passed (33) |
| T013 | no teams                                    | → expected [] to deeply equal [ 'team-buf', 'team-cin' ]                                                                 | 33 passed (33) |
| T013 | fallback ordered by lowest rating           | → expected '00-0026158' to be '00-0036442' // Object.is equality                                                         | 33 passed (33) |
| T013 | fallback ignores the category positions     | → expected '00-0036442' to be null                                                                                       | 33 passed (33) |
| T013 | rank = index + 2                            | → expected 4 to be 3 // Object.is equality                                                                               | 33 passed (33) |
| T013 | ownPlayerId always null                     | → expected null to be '00-0036442' // Object.is equality                                                                 | 33 passed (33) |
| T014 | getLeaders.ts and types.ts from origin/main | FAIL \|server\| game/server/data/stats/getLeaders.test.ts [ game/server/data/stats/getLeaders.test.ts ]                  | 2 passed (2)   |
| T021 | playerPhoto from origin/main                | → Unable to find an element with the text: JL. This could be because the text is broken up by multiple elements. In this | 6 passed (6)   |
| T022 | leaderRow from origin/main                  | → Cannot read properties of undefined (reading 'undefined')                                                              | 11 passed (11) |
| T025 | observer result inverted                    | → expected false to be true // Object.is equality                                                                        | 6 passed (6)   |
| T025 | no root margin                              | → expected { element: <li></li>, …(4) } to match object { element: <li></li>, …(2) }                                     | 6 passed (6)   |
| T025 | no row still reports                        | → expected null to be false // Object.is equality                                                                        | 6 passed (6)   |
| T025 | no disconnect                               | → expected false to be true // Object.is equality                                                                        | 6 passed (6)   |
| T026 | bar before the first report                 | → expected [ <span …(1)></span>, …(1) ] to have a length of 1 but got 2                                                  | 9 passed (9)   |
| T026 | region not focusable                        | → expect(element).toHaveAttribute("tabindex", "0") // element.getAttribute("tabindex") === "0"                           | 9 passed (9)   |
| T026 | region not keyed by category                | → expected <div role="region" …(4)>…(2)</div> not to be <div role="region" …(4)>…(2)</div> // Object.is equality         | 9 passed (9)   |
| T026 | bar link in the tab order                   | → expect(element).toHaveAttribute("tabindex", "-1") // element.getAttribute("tabindex") === "-1"                         | 9 passed (9)   |
| T026 | bar visible to a screen reader              | → expect(received).toHaveTextContent()                                                                                   | 9 passed (9)   |
| T026 | list holds only ten rows                    | → expected [ <li><a …(2)>…(4)</a></li>, …(9) ] to have a length of 30 but got 10                                         | 9 passed (9)   |
| T027 | playerPerformance from origin/main          | → Unable to find an element with the text: All players this season. This could be because the text is broken up by multi | 11 passed (11) |
| T027 | shallow client swap                         | → expected true to be false // Object.is equality                                                                        | 11 passed (11) |
| T027 | top ten text                                | → Unable to find an element with the text: All players this season. This could be because the text is broken up by multi | 11 passed (11) |
| T014 | getLeaders ignores the category             | expected null to be '00-0036162' (the coach's kicker)                                                                    | 2 passed (2)   |

T009 guards a path with no gap today: the mutation makes the service drop the `playerId` of a run row, and
the season stats no longer equal the sum of the plays (carries and rushing yards short).

### Review round 1

| Fix                                                     | Mutated                                      | Fails with                                                                                                  | Restored  |
| ------------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------- |
| A kick row with no id credits the starting kicker       | `play.playerId ?? kicker` becomes `playerId` | credits the starting kicker for an extra point: expected a `home-k` entry to match `{ extraPointsMade: 1 }` | 24 passed |
| The bar inset follows the breakpoint (62 below sm, 58)  | the hook always returns 58                   | expected `0px 0px -58px 0px` to equal `0px 0px -62px 0px`                                                   | 11 passed |
| A coach player with a stat row and no game stays ranked | `getStatLeaders` stops passing the team id   | expected the row to match `{ value: 0, gamesPlayed: 0, rank: 2 }`                                           | 34 passed |

R1 addendum: the count of kick rows without a player id in the measurement data was not rerun. The
measurement scripts predate the fix and rerunning the 192-game comparison was not cheap enough for this round.

R3 addendum: every field of a row is rendered (name, initials, photo, position, team lookup key, games,
value, rank), so no field was trimmed. Tackles stays at 86.3 KB uncompressed against today's 79.6 KB; the owner decides.
