# Implementation Plan: The Real Teams' Logos in the Game

**Branch**: `lpansarini/red-59-logos-dos-times-reais-no-jogo` | **Date**: 2026-10-25 | **Spec**: [spec.md](spec.md)

## Summary

The 32 logos are files of the site; `teams.logo_url` names them; every team mark in the game goes
through `TeamMark`, which already drew a logo when the column had one, and now also picks a version
drawn for dark backgrounds and falls back to the colored box when the image fails. Loading the demo
league clears the column.

## Design

- **Images**: ESPN's 500 px PNGs from nflverse's public team list
  (`teams_colors_logos.csv`, column `team_logo_espn`), resized to 256 px (the largest mark is
  96 px on screen), in `packages/website/public/teamLogos/<abbreviation>.png` (lowercase, the
  game's abbreviations: `lar`, `was`). ESPN's `500-dark` versions go in `teamLogos/dark/` with
  the same names: eight differ (DAL, DEN, GB, LAR, LV, MIN, NYG, NYJ; the light ones of the Rams,
  Giants and Jets nearly vanish on the dark theme), the other 24 are the same image, kept so every
  logo has a dark path. The list pointed the Panthers at the dark version; the light set uses
  their regular one like everyone else.
- **Migration** `20261025182654_team_logos.sql`: one `UPDATE … FROM (VALUES …)` setting `logo_url = '/teamLogos/<abbr>.png'` for
  the 32 team ids. Data only, so it needs no drizzle-kit journal entry.
- **`TeamMark`**: `logoUrl` optional (`TeamInfo` has it optional); in the dark theme
  (`next-themes` `resolvedTheme`) it shows `teamLogoForTheme(url, true)`, the `dark/` path for a
  logo under `/teamLogos/`; an image that fails to load switches to the box (`onError`).
- **Screens**: the franchise card and details modal, the schedule's game card and header, the roster
  header and the live scoreboard drew their own box (some with an `<img>` over the team color);
  they now render `TeamMark`. The division standings show the rank as text beside the team's mark.
  The Central and the career bar already used `TeamMark`. The live scoreboard keeps its own box
  (`team-box`) when a team has no logo.
- **Demo league**: `applyDemoLeague` sets `logoUrl: null` with the rest of each team's identity.

## Constitution Check

- **I**: spec from RED-59 with the issue verbatim; the owner chose the source (2026-10-25).
- **II**: tests for the 32 logo files (light and dark) behind the data, the dark choice, the
  fallback on a failed image, the logos on the franchise card, standings and scoreboard, and the
  demo clearing them (it failed without the change).
- **III**: `teamLogoForTheme` in its own file next to `TeamMark`.
- **V**: a new migration; none edited.
- **VI**: Measurement is "None" in the spec (looks, not behaviour).

## Out of scope

The site's landing page; the logos' legal review (accepted risk, before charging or opening the
game to the public).
