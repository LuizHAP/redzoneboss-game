# Research: Week recap after advancing

## How a week closes today

- **From the Central**: the week card's Advance (`HqPage.advanceWeek`) runs `useAdvanceToNextWeek` →
  `runAdvanceWeekFlow` → the `advanceWeek` Server Action with the displayed week
  (`snapshot.season.currentWeek`). The action is a `playerAction`, which calls Next's `refresh()`, so
  the Central re-renders with the new week. Nothing else happens on success.
- **After a live game**: `useLiveGameBroadcast` passes `goToDashboard` (`router.push(dashboard)`) to
  `usePostGameAdvance`. The final screen's continue calls `advance({ week, games: [] })` and then
  `goToDashboard` after 1 s, success or not. A game opened already finished (`openedFinished`) goes
  straight to the Central without advancing.
- **Simulate rest** (`useSimulateRest`) loops `advanceWeek(via: 'simulate_rest')` over the rounds;
  **Watch** closes the round inside `watchRound` on the server. Neither goes through the two paths
  above.
- Both advance paths send `week_advanced` with `via: 'card'` (the live game's advance has no `via`
  of its own).

## How the Central reads its data

`app/play/dashboard/page.tsx` → `getHub(player)` → `loadHubSnapshot(db, teamId, seasonId)` (league).
The service already loads **every game of the career's season** in one query (`loadSeasonGames`) and
the season's `team_stats` (seed, finish); `buildHubSnapshot` (a pure domain function) turns them
into `HubGame`s and picks the week's games, results and upcoming. The snapshot reaches the client
through `CareerHub` → the career context, which `HqPage` reads.

The displayed week (`displayedWeek`) is the first week with an unfinished game in the regular
season, and the season's stored week in the playoffs and once completed.

## D1. The recap is part of the Central's snapshot, asked for by week

**Decision**: `loadHubSnapshot` takes an optional `recapWeek`; `buildHubSnapshot` passes it, with
the season's `HubGame`s it already built, to a new pure domain function `buildWeekRecap`, and the
snapshot gains `recap: HubWeekRecap | null`. The dashboard page reads `?recap=N` and passes it
through `getHub(player, recapWeek)`.

**Rationale**: the issue asks for the scores from the Central's own call (FR-006). The games are
already in memory, so the recap costs no query. Only the dashboard page asks for it; every other
page calling `getHub` gets `recap: null`.

**Alternatives**: always shipping the latest closed week in the snapshot (16 more games on every
page of the game, for a dialog seen once a week); a separate action fetched by the dialog (an
extra request after the Central loads, against SC-002).

## D2. Which week may be recapped

**Decision**: `buildWeekRecap` returns a recap only when all of these hold, else `null`:

- the week has at least one game in the season, and at least one of them is completed;
- no game of a later week is completed (it is the latest closed week);
- it is before the displayed week, or the season is completed (the Super Bowl closes the season and
  the displayed week stays on it).

**Rationale**: FR-008. This rejects the week being played (its own game may already be final
before the advance), weeks from long ago, future weeks and garbage, without trusting the address.
It also covers the 2026 season's empty week 17 (16 weeks of games, `total_weeks` 17): "Start the
playoffs" closes week 17, which has no games, so no recap opens; week 16's recap opened when week
16 was advanced.

**Alternatives**: comparing with the season's stored week only (it differs from the displayed week
in the regular season and does not move when the season completes).

## D3. Why the team had no game

**Decision**: from what the snapshot already has (the team's `team_stats` seed and finish):

| Recap week     | Team has no game and…                              | Reason          |
| -------------- | -------------------------------------------------- | --------------- |
| Regular season | always                                             | `bye`           |
| Playoff round  | no seed                                            | `outOfPlayoffs` |
| Playoff round  | seeded, no finish (only the Wild Card's top seeds) | `firstRoundBye` |
| Playoff round  | seeded, finish set                                 | `eliminated`    |

**Rationale**: the same reading the week card uses (`offWeekOf` in `buildWeekCard`); the recap is
only shown for the week just closed, so the current seed and finish describe that round.

## D4. The address and the dialog

**Decision**:

- `gamePaths.dashboardRecap(week, from)` builds `/play/dashboard?recap=7` (Central) or
  `/play/dashboard?recap=7&from=game` (live game).
- Central: after `advance` resolves `ok`, `HqPage` calls `router.replace(dashboardRecap(week))` with
  the week it closed. The action's own refresh and this navigation may each render the Central once;
  the dialog opens with the render that carries the recap.
- Live game: `usePostGameAdvance` goes to `dashboardRecap(week, 'game')` when the advance is `ok`,
  to the plain Central otherwise (failure, game opened finished), as today.
- Continue (or Escape, or a click outside) closes the dialog and removes `recap` and `from` from the
  address with `window.history.replaceState`, which the App Router follows without a server
  render; a later refresh or reload then asks for no recap (FR-007).

**Rationale**: the issue names `/dashboard?recap=N`. The address makes the recap survive the
navigation from the game page and belong to that visit only; nothing is stored. `from` exists only
for the measurement (D6).

**Alternatives**: a client flag kept across the navigation (lost on the live game's full route
change, and invisible to the server that loads the data); `router.replace` on Continue (a second
server render of the Central for nothing).

## D5. The dialog's look

**Decision**: the game's `Dialog` (`components/ui/dialog`), title in the display font, the team's
line built like the Central's `ResultRow` (`OutcomeChip`, `matchupSides`, `gameResult`, `TeamMark`)
but larger, the other games with the Central's `LeagueGameRow` in a two-column grid that becomes one
column below `sm`, a scrollable body under a fixed header and footer, and one primary CONTINUE
button.

| Recap          | Title            |
| -------------- | ---------------- |
| Regular week 7 | Week 7 final     |
| `wild_card`    | Wild Card final  |
| `divisional`   | Divisional final |
| `conference`   | Conference final |
| `super_bowl`   | Super Bowl final |

Off-week lines: "Bye week", "First-round bye", "Eliminated", "Out of the playoffs".

**Rationale**: the brief has no drawn screen (spec Assumptions); reusing the Central's rows keeps
the dialog consistent with what the player sees under it in both themes.

## D6. Measurement

**Decision**: browser event `week_recap_viewed`, sent once when a recap opens (a ref keyed by the
week guards re-renders):

```ts
week_recap_viewed: {
  week: number;
  playoff_round: PlayoffRound | null;
  via: 'card' | 'live_game';
  outcome: 'win' | 'loss' | 'tie' | 'bye' | 'first_round_bye' | 'eliminated' | 'out_of_playoffs';
}
```

Chart on the engagement dashboard ("Redzone · Engajamento"): "Resumos da semana vistos", a weekly
trend of `week_recap_viewed` against `week_advanced` with `via = card` (both advance paths send
`card`), so the gap shows advances whose recap never opened.

**Rationale**: only the browser knows the dialog opened (a browser event, as the catalog's rule
says). The spec's "Central's dashboard" does not exist; the game's play charts live on the
engagement dashboard, so the chart goes there (spec amended).
