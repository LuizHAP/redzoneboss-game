# Contract: HQ snapshot and advance by week

Both endpoints use the server's envelope: `{ "success": true, "data": … }` on success and
`{ "success": false, "error": { "message", "statusCode" } }` on failure (`middleware/errorHandler.ts`).
Types are in `@endzone/shared/types/hub` (see [data-model.md](../data-model.md)). The world is
shared and unauthenticated, as every route today (research R1, R16).

## GET /api/hub/:teamId

Everything HQ and the career bar show, in one request (FR-018).

**Path**: `teamId`, a team id such as `team-gb`.

**Responses**:

| Status | When                 | Body                                                                        |
| ------ | -------------------- | --------------------------------------------------------------------------- |
| 200    | the team exists      | `{ success: true, data: HubSnapshot }`                                      |
| 404    | no team with that id | `{ success: false, error: { message: "Team not found", statusCode: 404 } }` |
| 500    | database failure     | the error handler's body                                                    |

A missing season is not an error: `data.season` is `null`, `data.weekCard` is `null` and the lists
are empty.

**Example** (illustrative values; Green Bay in week 7, game day, lists shortened):

```json
{
  "success": true,
  "data": {
    "team": {
      "id": "team-gb",
      "city": "Green Bay",
      "name": "Packers",
      "abbreviation": "GB",
      "primaryColor": "#203731",
      "secondaryColor": "#FFB612",
      "logoUrl": null,
      "conference": "NFC",
      "division": "North",
      "stadium": { "name": "Lambeau Field", "capacity": 81441 }
    },
    "season": {
      "id": "season-2026",
      "year": 2026,
      "status": "regular",
      "currentWeek": 7,
      "totalWeeks": 18
    },
    "record": {
      "wins": 3,
      "losses": 3,
      "ties": 0,
      "pointsFor": 131,
      "pointsAgainst": 127,
      "divisionPosition": 2
    },
    "weekCard": {
      "state": "gameDay",
      "game": {
        "id": "<game uuid>",
        "week": 7,
        "status": "scheduled",
        "scheduledDate": "2026-10-18",
        "home": {
          "team": { "id": "team-gb", "abbreviation": "GB", "…": "…" },
          "record": { "wins": 3, "losses": 3, "ties": 0 },
          "score": 0
        },
        "away": {
          "team": { "id": "team-no", "abbreviation": "NO", "…": "…" },
          "record": { "wins": 2, "losses": 4, "ties": 0 },
          "score": 0
        }
      },
      "nextGame": { "id": "<game uuid>", "week": 8, "…": "…" },
      "strength": { "home": 74, "away": 71 }
    },
    "weekGames": [{ "id": "<game uuid>", "…": "…" }],
    "results": [{ "id": "<game uuid>", "week": 6, "status": "completed", "…": "…" }],
    "upcoming": [{ "id": "<game uuid>", "…": "…" }],
    "division": [
      {
        "team": { "id": "team-det", "…": "…" },
        "wins": 4,
        "losses": 2,
        "ties": 0,
        "pointsFor": 150,
        "pointsAgainst": 120,
        "winPercentage": 0.667,
        "pointDifferential": 30,
        "position": 1
      }
    ],
    "roster": {
      "count": 56,
      "averageOverall": 68,
      "topPlayers": [
        {
          "id": "<player id>",
          "firstName": "Marcus",
          "lastName": "Hill",
          "position": "QB",
          "number": 10,
          "overall": 88
        }
      ],
      "payroll": 646600000,
      "salaryCap": 255400000
    }
  }
}
```

**Guarantees**:

- `season.currentWeek` equals `GET /api/schedule/season/current`'s `currentWeek` at the same moment
  (one `findCurrentWeek`, R2).
- `division` lists the same four teams in the same order as the Standings screen's table for that
  division (shared `divisionOrder`, R6). `record.divisionPosition` is the team's `position` there.
- Every `record` inside a `HubGame` equals that team's row in `GET /api/standings`.
- `weekCard.state` follows research R3. `strength` is set only in `gameDay` and `inProgress`.
- `results` holds at most 5 games and `upcoming` at most 5. `weekGames` holds every game of the
  current week (16 in a full regular-season week).

## POST /api/schedule/advance-week (changed)

**Body**: `{ "seasonId"?: string, "week"?: number }`. `week` is new.

| Case                                                 | Status   | Effect                                                                                        |
| ---------------------------------------------------- | -------- | --------------------------------------------------------------------------------------------- |
| `week` absent                                        | as today | stored `current_week` closed, 409 only for `in_progress` games                                |
| `week` not a positive integer                        | 400      | nothing changes                                                                               |
| `week` given, a game of that week is not `completed` | 409      | nothing changes; message names the week and the count                                         |
| `week` given, every game of that week is `completed` | 200      | background workers of that week stopped, season stats recalculated, `current_week = week + 1` |
| the same `week` sent again after a success           | 200      | `current_week` stays `week + 1` (idempotent)                                                  |

**200 body**: unchanged, `{ previousWeek, currentWeek, seasonId, completedGames }`, with
`previousWeek = week` and `currentWeek = week + 1`.

A week with no games at all (a bye for everyone, such as week 17 today) passes the check and
advances.

## Client flow that drives the advance

`runAdvanceWeekFlow` (frontend, `hooks/useAdvanceToNextWeek/`) keeps today's requests, in order, and
reports progress with today's messages:

1. `GET /api/games/:gameId`, only when started from a game, to read the week.
2. `GET /api/schedule/week/:week`. Message: "Getting week games...".
3. `POST /api/schedule/game/:id/simulate` for each `scheduled` game, one at a time. Message:
   "Simulating remaining games (i/n)...".
4. `POST /api/schedule/week/:week/accelerate-background-simulation`. Message: "Finishing the other
   games...".
5. `POST /api/schedule/advance-week` with `{ "week": week }`. Message: "Advancing to next week...".

It resolves to `{ ok: true, week: week + 1 }`, or to `{ ok: false, message }` on the first failure.
Started from HQ, it begins at step 2 with the snapshot's `season.currentWeek`.
