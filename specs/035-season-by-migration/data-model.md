# Data Model: Current Season by Migration, No Local Seed

No table changes. The migration writes rows into existing tables.

| Table        | Rows | Values                                                                                                                                                                                       |
| ------------ | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `seasons`    | 1    | `season-2026`, "2026 NFL Season", year 2026, `regular`, week 1 of 18, 2026-09-07 to 2027-02-09                                                                                               |
| `team_stats` | 32   | one per team for `season-2026`, every count 0, no ranks                                                                                                                                      |
| `games`      | 256  | weeks 1 to 16, 16 games per team, at most one a week, home split as the seeded shuffle gives it, `scheduled`, scores 0, quarter 0, `15:00`, the home team's stadium, ids drawn from the seed |

`createdAt` and `updatedAt` are left to the database defaults, so the file holds no clock value.

The schedule is the one the seed builds today (checked on 2026-10-08): `createNFLSchedule` fills
weeks 1 to 16 with no byes, and its home split is not balanced (6 to 10 home games per team in an
unseeded run). The season row still says 18 weeks, as it does today; weeks 17 and 18 have no games.
Changing the schedule rules is out of scope.

**Lifecycle**: the app then plays, finishes and advances these games and updates the standings as it
does today. RED-11 converts or removes this global season.
