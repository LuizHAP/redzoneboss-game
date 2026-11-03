# Research: RED-13

## D1. What counts

- Decision: the whole roster. `summarizeRoster` and `SalaryCapService` already sum every status;
  the rule is kept and pinned by a test.
- Rationale: it is the NFL's cap rule, and it is what the owner chose (2026-11-03).
- Alternatives: active only. Rejected: 23 teams below the floor and the cap never reached.

## D2. The floor

- Decision: a warning on the payroll block, with the amount below the floor, never a block.
- Rationale: in the NFL the floor is a cash-spending rule over several years, so a per-season
  hard rule would be wrong. The warning tells the player without inventing a penalty.
- Alternatives: nothing (the player would not know the floor exists); a rule in the cap screen
  (RED-17's scope).

## D3. Teams outside the band (local database, season 2026, measured 2026-11-03)

- Over the cap: NE $307.5M, LAR $305.5M, SEA $302.6M. They are real payrolls (the whole roster is
  summed as the NFL does), shown as over the cap.
- Below the floor ($253.05M): MIA $125.9M, NO $200.1M, NYJ $207.9M, CLE $212.5M, PHI, ATL, HOU,
  ARI, JAX, SF and BUF (11 teams in all, as the issue measured).
- Missing contracts are not the cause. The import gives a player the league minimum
  ($795k rookie, $1.125M veteran) only when no contract is found; counting players at exactly
  those salaries gives 0 for MIA, CLE and PHI, 1 for NO and 2 for NYJ among 76 to 83 players.
- The cause is dead money. The real cap counts money owed to released players, and the game has
  no such entries (specs/060-real-rosters SC-006 already says Miami can sit far below for this
  reason). Miami's active players average $2.0M against $4.3M league-wide.
- The source files were not on this machine to recheck row by row; the check above uses the
  imported data itself. Downloading them again needs the owner's approval (060 FR-014).

## D4. Where the warning shows

- `HubRoster` gains `salaryFloor`, filled from the same league rules as the cap.
- The Central's `PayrollBar` shows the floor line; the Roster page already loads the hub, so the
  Roster screen renders the same `PayrollBar` with the hub's roster numbers (no second query, so
  the two cannot disagree).
