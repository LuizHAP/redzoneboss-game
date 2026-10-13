# Research: Real 2026 Rosters with Names, Teams and OVR

Technical decisions for [plan.md](plan.md), taken on 2026-10-12. The owner approved the downloads
the same day; the files were read from a local folder outside the repository.

## Data checked (nflverse, 2026-10-12)

| File                                               | Size    | What it gives                                                                                                                                                                                                                              |
| -------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `rosters/roster_2026.csv.gz`                       | 375 KB  | 3,033 rows: each player's latest week and status in 2026 (ACT, INA, RES, DEV, CUT, RET, EXE, TRD), names, position group and `depth_chart_position`, number, birth date, height, weight, college, years in the league, draft slot, all ids |
| `depth_charts/depth_charts_2026.csv.gz`            | 12.5 MB | dated ESPN snapshots per team: formation (`Base 3-4 D`, `Base 4-3 D`, `3WR 1TE`, `Special Teams`), slot (`LT`, `LDE`, `WLB`, `LCB`, `NB`, `FS`…) and rank                                                                                  |
| `contracts/historical_contracts.parquet`           | 11.1 MB | 53,290 contracts (OverTheCap): `gsis_id`, `is_active`, `year_signed`, `years`, `apy`, `apy_cap_pct`, draft, and `season_history` with each year's `cap_number`; Snappy-compressed                                                          |
| `snap_counts/snap_counts_{2025,2026}.csv.gz`       | 642 KB  | snaps per game: `pfr_player_id`, offense, defense and special teams share                                                                                                                                                                  |
| `stats_player/stats_player_reg_{2025,2026}.csv.gz` | 276 KB  | season totals by `player_id` (gsis): passing, rushing and receiving yards, EPA and CPOE, and defensive tackles, sacks, QB hits, interceptions and passes defended                                                                          |

Measured on these files:

- **Current rosters**: 2,533 players, 73 to 87 per team, once each team's latest week is taken (30
  teams at week 5, 2 on bye at week 4). 1,738 are active (ACT or INA), 52 to 55 per team.
- **Depth charts**: 1,722 of the 1,738 active players are in the latest snapshot. Its base defense
  is a 3-4 for 19 teams and a 4-3 for 13.
- **Snaps**: 1,357 active players have snaps in 2025 or 2026. 346 have no `pfr_id`, most of them
  rookies.
- **Draft slots**: 855 current players have no draft slot (undrafted).
- **Team codes**: the source uses `LA` for the Rams and `NE` for the Patriots; the game's ids are
  `team-lar` and `team-nep`. Every other code is the game's id without the prefix.

## D1. Who is on each team

- **Decision**: for each team, take the rows at that team's latest week. Status maps as follows:
  - ACT and INA (game-day inactive, still on the 53) become `active`;
  - RES (injured reserve, PUP, NFI) becomes `injured_reserve`;
  - DEV becomes `practice_squad`;
  - EXE becomes `inactive`.

  CUT, RET, TRD and TRT rows are left out.

- **Rationale**: the season file keeps each player's last row, so a player released in week 3
  shows week 3 and CUT; taking the team's latest week drops him. The simulation already plays only
  `active` players (`prepareTeamRoster` in both roster preparers).
- **Alternatives**: the weekly roster file (482 KB, one more download), which gives the same
  answer.

## D2. Real positions to game positions

- **Decision**: the latest depth-chart snapshot decides the slot, and the team's base defense
  decides the front:
  - **Offense**: QB, RB, FB, WR and TE map directly. On the line, LT, LG, C, RG and RT come from the
    depth chart. A tackle or guard missing from it (practice squad, injured reserve) takes the side
    with fewer players on that team.
  - **4-3 teams**: LDE and RDE become DE; LDT and RDT become DT, and NT stays NT; WLB and SLB become
    OLB; MLB stays MLB.
  - **3-4 teams**: the outside backers (WLB and SLB, the edge rushers) become DE; LDE and RDE
    become DT, and NT stays NT; LILB becomes MLB and RILB becomes OLB.
  - **Secondary**: LCB and RCB become CB; FS and SS stay. The nickel spot (NB) is a role: a player
    the roster lists as a safety stays a safety (Kyle Hamilton), anyone else becomes CB. At equal
    rank, a player's base slot wins over NB.
  - **Specialists**: K, P and LS stay. KR and PR slots are ignored.
  - **Players off the depth chart** fall back to `depth_chart_position` with the same base-defense
    rule (OLB → DE on a 3-4 team, ILB → OLB, S → FS or SS by need, DB → CB).
- **Slot filling**: after mapping, each team must have an active player for every starting slot
  (QB; two RB/FB; three WR; TE; LT, LG, C, RG, RT; two DE; two DT/NT; two OLB; MLB/ILB; two CB; FS;
  SS; K; P; LS). A short slot borrows the best active player from the nearest position:
  - G to C, and T to G;
  - FS and SS for each other;
  - OLB to MLB, DE to OLB, DT to DE;
  - CB to a safety spot.

  The import prints every borrow. A slot it cannot fill stops the import.

- **Rationale**: the game always lines up a 4-3 (`starterSelector.ts`). Mapping 3-4 edge rushers to
  DE puts the pass rushers where the engine expects them, and the depth chart gives sides, which
  the roster file does not.

## D3. Where the OVR comes from

- **Decision**: each player gets a score from five signals, each turned into a 0–1 percentile
  within his game position across the league:
  1. **Depth role** in the latest snapshot: rank 1 → 1.0, rank 2 → 0.6, rank 3 → 0.35, deeper or
     absent → 0.15.
  2. **Snap share**: offense or defense share per game played, 2026 weighted 0.6 and 2025 0.4;
     special teams share for K, P and LS.
  3. **Contract value**: `apy_cap_pct` of the player's current contract.
  4. **Production per game**, by position:
     - QB: passing plus rushing EPA;
     - RB: scrimmage yards;
     - WR and TE: receiving yards and EPA;
     - DE, DT and OLB: sacks, QB hits and tackles for loss;
     - MLB: tackles and tackles for loss.

     Line players, defensive backs and specialists have no production signal. Coverage stats
     (interceptions, passes defended) reward the corners quarterbacks dare to target, and dragged
     Pat Surtain to 83 in the first run.

  5. **Draft slot**: pick 1 → 1.0, falling to 0.1 at the last pick, undrafted 0.

  The weights, renormalized over the signals a player has:
  - **Veterans**: depth 0.30, snaps 0.25, contract 0.25, production 0.20.
  - **Players in their first two seasons**: depth 0.35, snaps 0.25, draft 0.30, production 0.10.
    A rookie contract says little about their level.
  - **Any player still on the deal he signed entering the league** (`year_signed` ≤ `entry_year`):
    his draft slot stands in for the contract value. Without it, line starters on rookie deals rated
    on depth and snaps alone and topped the veterans (Fautanu and Paul above Wirfs and Sewell).

  Ties break by the source's player id, so the result is deterministic.

- **Rationale**: the owner chose public data only (no Madden ratings). Each signal alone misleads:
  rookie deals undervalue young stars, snaps miss injured stars, production ignores linemen.
  Together they rank players the way a fan would.
- **Alternatives**: contract and draft only (simpler, but wrong for cheap young starters); a
  regression on a proprietary rating (excluded).

## D4. Keeping the simulation's balance

- **Decision**: the score only orders players. The ratings themselves come from the game's own
  generated rosters:
  - for each game position, the seeded generator (`REFERENCE_DATA_SEED`) is run with its template
    count per team × 32;
  - the league's best real players at that position receive exactly that multiset of ratings, best
    score to best rating;
  - players beyond that count (extra depth, practice squad, injured reserve) get ratings falling
    from one below the generated minimum to a floor of 45, in rank order.

  Within each team and slot group (RB/FB, DT/NT, MLB/ILB), the ratings of the players on the depth
  chart are then reordered to follow their depth rank. The depth-chart starter therefore starts,
  since the game picks starters by OVR. Ratings are only swapped between those players, never
  created.

- **Rationale**: the engine's reference bands were tuned on the generated rosters. Giving the same
  ratings to the same number of best players keeps the league's starter strength where the bands
  were measured (SC-005, FR-006), while the order follows real level (FR-005).
- **Check**: the realism tests that run on the migrated rosters (`initTestDatabase`) keep passing,
  and the import report prints, per position, the share of depth-chart starters in the top half
  (SC-003) and the rating of each player on the star list (SC-004).

## D5. Contracts

- **Decision**: take each player's latest active contract by `gsis_id`:
  - **Salary**: the 2026 `cap_number` from `season_history`, or `apy` when 2026 is absent.
  - **Years**: `year_signed + years − 2026`, at least 1.
  - **No contract**: the league minimum from `league_rules`, rookie or veteran by experience, and 1
    year.
- **Rationale**: the cap number is what counts against the cap in a season; APY covers the years
  the history leaves out. Payrolls land near the real ones (SC-006 allows 70–120% of the game's
  $255.4M cap).
- **Alternatives**: APY for everyone (simpler, but it ignores restructures and the 2026 cap hit).

## D6. Ids, the first import and refreshes

- **Decision**: a player's id is his `gsis_id` (one current player lacks it and takes
  `espn-<espn_id>`). Every import migration does the following:
  1. delete the stats of the generated players (ids starting with `player-`), then those players;
  2. insert the snapshot's players with `ON CONFLICT (id) DO UPDATE`;
  3. turn every real player missing from the snapshot into a free agent (`team_id` null, status
     `free_agent`), keeping his stats.
- **Rationale**: step 1 only does something the first time; steps 2 and 3 make a refresh move a
  player between teams without a duplicate (FR-012) and keep future history.

## D7. The reference-data export stops writing players

- **Decision**: `yarn db:reference-data` keeps exporting stadiums and teams only. The generator
  stays, because D4 uses its seeded ratings.
- **Rationale**: an export after this feature would bring the 1,792 generated players back with
  their old ids (`ON CONFLICT DO NOTHING` does not stop new ids).

## D8. Status-blind roster reads

- **Decision**: the background worker's player map (`backgroundGameSimulationFacade.ts`) reads
  only active players and drops its arbitrary `limit(53)`. Its test crowds a roster the way a real
  one is (injured and practice squad players first, ball carriers past row 53): without the fix,
  28 of the live plays had no player name.

  The HQ lineup strength stays as it is: it counts the players marked `is_starter`, and the import
  marks only active ones. The simulation's roster preparers already filter on `active`.

- **Rationale**: with 73 to 87 players per team, an arbitrary 53 leaves out active players.

## D9. Reading the files

- **Decision**: `node:zlib` plus a small CSV reader (quoted fields, commas, newlines) for the `.csv.gz`
  files, and `hyparquet@1.31.2` (MIT, no dependencies, approved 2026-10-12) as a backend
  devDependency for the contracts parquet. The import never downloads: it reads a folder given on
  the command line, and the quickstart lists the download commands for the owner to approve.
- **Rationale**: the project has no CSV dependency, and the files are simple. The downloads stay a
  separate, visible step (FR-014).

## D10. The demo league

- **Decision**: no change. `athleteNames.txt` is every `display_name` of the nflverse players
  table, downloaded the same day, so it already holds the imported players. Players carry their
  `full_name` (Sauce Gardner, Cam Ward, Sebastian Joseph-Day, Derek Stingley Jr.), the same name as
  that list; the legal first name (`first_name`) and `football_name` missed 22 of them. A test on
  the migrated database checks that every active player's name is on the list.
- **Rationale**: the demo league already avoids every name on the list (FR-015); adding the
  database's names would make it avoid its own names on a second run.

## D11. The 2026 league rules (owner's checkpoint, 2026-10-12)

- **Decision**: a custom migration (`20261012221242_league_rules_2026.sql`) sets:
  - the cap to $301.1M, the median `apy ÷ apy_cap_pct` of the 2026 contracts of $10M or more;
  - the floor at the same share of the cap as before ($253.05M);
  - 55 active players, for the two game-day elevations;
  - 17 on the practice squad, for the international pathway player.

  The minimum salaries stay.

- **Rationale**: real payrolls ran from 49% to 120% of the 2024 cap the game had. 26 teams carry
  54 or 55 active players and 4 carry 17 on the practice squad, which the game's validation would
  flag.

## Results of the import (2026-10-12)

- **Rosters**: 2,536 players on 32 teams, 73 to 87 each: 1,738 active, 308 on injured reserve, 487
  on practice squads and 3 exempt. No slot borrow was needed.
- **Starters**: 734 of 776 depth-chart starters (94.6%) rate in the top half of their position,
  and all 32 starting QBs are in the top 32.
- **Stars**: every name on the star list (`importReport.ts`) rates 85 or higher. Puka Nacua (83)
  left the list by the owner's choice.
- **Payrolls**: 42% to 102% of the 2026 cap, median about 87%.
- **Simulation**: the full backend suite, the realism and background tests included, passes on the
  real rosters.
