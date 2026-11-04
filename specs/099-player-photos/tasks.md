# Tasks: Player photos in the Roster and Player Details

- [x] T001 `players.photo_url` in the schema and its migration (`yarn db:generate`)
- [x] T002 The import writes `headshot_url` (`buildPlayerRow`, `types`), with its test
- [x] T003 `buildPlayerPhotosSql` + `exportPlayerPhotos.ts` + the root script `db:player-photos`, with a test; write and commit the data migration from the real file
- [x] T004 `applyDemoLeague` clears the photos, with a test
- [x] T005 [US1] `playerPhotoUrl` and `PlayerPhoto` (photo, number, broken image), with tests
- [x] T006 [US1] `playerTable` row shows the photo or the number circle; test
- [x] T007 [US2] `playerHeader` shows the 96 px circle; test
- [x] T008 [US3] A career's roster keeps the photos (league test over `rosterOf`)
- [x] T009 `yarn typecheck`, `yarn lint`, `yarn test` (done); owner's browser check with the real league and the demo (pending, owner)

## Notes

- `yarn db:player-photos <folder>` wrote `20261104124451_player_photos.sql`: 2521 of the 2540 players
  on a roster in the current file have a link (99.3%).
- The photo is requested from the NFL's CDN at twice the circle's size (`c_thumb,g_face`), 4 KB
  instead of the 3.8 MB original.
- In the list the number column stays and a photo-less player's number shows again in the 40 px
  circle, as the design draws it.
- The data migration and `players.photo_url` are what the owner removes if the photos are not
  shipped before the open launch.
- The photo migration rewrites every `players` row, which reshuffled the storage order that
  `loadWeekRosters` read without an `ORDER BY`; one seeded game of `seededLiveGame` ended 38-31
  instead of 38-30. The roster read now orders by id, so no data migration can decide a seeded game,
  and that one line of the snapshot moved with it.
