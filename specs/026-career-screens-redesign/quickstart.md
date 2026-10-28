# Quickstart: Roster, Schedule and Standings in the career's design

Run against the local stack (the owner's `yarn dev` from `.worktrees/red-26`; find the site's port
with `lsof`), signed in with the local account, with a career that has played some weeks. Compare
each screen with its artboard on the Design canvas, page "Carreira"
(https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz).

## 1. Roster (`Roster`, `RosterPlayer`)

1. Open `/play/roster`: no page header; four counters; one "Players" block with List/Grid, the five
   status tabs with counts, the filters, and the list grouped by position.
2. Switch every status tab, Grid and List, filter by group and position, sort and flip direction.
3. Open a player: Player Details with its two tabs; run "Bench Player" on an active player and see
   the roster change; open OVR Analysis.

## 2. Schedule (`Schedule`)

1. Open `/play/schedule`: tabs, the week block, "Your game" above "Other games".
2. Pick weeks and rounds; "Go to Current Week".
3. Playoffs tab: seeds and the bracket.

## 3. Standings (`Standings`, `StandingsTeam`)

1. Every tab: Standings (division tables, "You"), Rankings (All/AFC/NFC, sort), Players (categories),
   Games (status, week, pages), Compare (two teams).
2. Open a team: the team view and a game's plays.

## 4. Width, themes, keyboard

At 1440 and 390 px, light and dark: no sideways page scroll, tables scroll in their block, every
control reachable by Tab with visible focus. Shoot each screen for the side-by-side record.
