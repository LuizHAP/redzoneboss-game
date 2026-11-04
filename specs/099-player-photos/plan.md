# Implementation Plan: Player photos in the Roster and Player Details

**Branch**: `lpansarini/red-99-fotos-dos-jogadores-no-roster-e-no-player-details` | **Date**: 2026-11-04 | **Spec**: [spec.md](spec.md)

## Summary

A nullable `players.photo_url`, filled by the real-roster import and by a data migration, read by the
Roster's list and the Player Details header through a `PlayerPhoto` component that asks the CDN for a
resized square and falls back to the number.

## Technical Context

TypeScript, Drizzle on Supabase Postgres, React 19 in `packages/website`. One new column and one data
migration; no dependency.

**Migration safety**: the column is nullable with no default, so the previous release inserts and
reads without it; the new release treats a missing value as no photo.

## Constitution Check

I–V: the import and the demo clearing are tested; the screens keep their tests and gain one for the
photo. VI: the spec's Measurement is "None".

## Design source

Canvas "Carreira", artboard "Fotos dos jogadores" (`PlayerPhotos.dc.html`): list rows with a 28 px
number column, then a 40 px round photo (or a 40 px round number on the muted tone), the name and the
rating; header with a 96 px round photo (or a 96 px number, 36 px type), `#10 · Quarterback`, the name
in Oswald 26 px and the status.

## Changes

- `packages/database/src/schema/players.ts`: `photoUrl` (`photo_url`, text, nullable); migration from
  `yarn db:generate`.
- `packages/tools/src/db/realRosters/buildPlayerRow.ts` and `types.ts`: `photoUrl` from
  `headshot_url`.
- `packages/tools/src/db/playerPhotos/`: `buildPlayerPhotosSql` and `exportPlayerPhotos.ts`
  (`yarn db:player-photos <folder>`): one `UPDATE players … FROM (VALUES …)` migration from the roster
  file alone. The migration it wrote is committed.
- `packages/tools/src/db/demoLeague/applyDemoLeague.ts`: `photoUrl: null` on every player.
- `packages/website/game/lib/roster/types.ts`: `photoUrl?: string | null`.
- `packages/website/game/components/roster/playerPhoto/`: `PlayerPhoto` (`sm` 40, `lg` 96),
  `playerPhotoUrl` (the CDN's resize).
- `playerTable` and `playerHeader` use it; the mock roster rows gain the field.

## Order

1. Schema, migration, import, photo migration, demo clearing, with tests.
2. `PlayerPhoto`, the table and the header, with tests.
3. typecheck, lint, tests; browser check by the owner (real league, then demo).
