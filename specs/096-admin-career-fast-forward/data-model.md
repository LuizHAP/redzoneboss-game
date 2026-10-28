# Data Model: Admin fast-forwards a career through real weeks

## careers.fast_forward (new, nullable jsonb)

| Field         | Type                | Meaning                                     |
| ------------- | ------------------- | ------------------------------------------- |
| `adminUserId` | uuid                | `users.id` of the admin holding the career  |
| `target`      | `FastForwardTarget` | where the run stops                         |
| `fromYear`    | int                 | season year when the run started            |
| `fromWeek`    | int                 | season week when the run started            |
| `startedAt`   | ISO timestamp       | run start                                   |
| `touchedAt`   | ISO timestamp       | last step that closed a week (or the start) |

- Held: `fast_forward is not null and touchedAt > now() - FAST_FORWARD_LAPSE_MS` (3 min).
- Taken by a conditional update; refreshed per step; set to null at the end of a run.
- A stale mark found when taking it is the trace of an abandoned run (event `abandoned`).

## FastForwardTarget

```text
{ kind: 'week', week: 1..totalWeeks-1 }   # stop after closing that regular-season week
{ kind: 'regularSeasonEnd' }              # playoffs seeded, Wild Card week, nothing played
{ kind: 'superBowl' }                     # season completed, champion recorded
{ kind: 'nextSeason' }                    # offseason run, next season at week 1
```

Reached when, after a step:

- `week`: season `regular` and `currentWeek > week` (or a later stage);
- `regularSeasonEnd`: season status `playoffs` or later;
- `superBowl`: season status `completed`;
- `nextSeason`: the career's latest season is newer than `fromYear`.

A target is refused at start when it is already reached.

## FastForwardStep (answer of one step)

| Field                   | Meaning                                                |
| ----------------------- | ------------------------------------------------------ |
| `year`, `week`, `stage` | where the career stands after the step                 |
| `closed`                | what the step did: `week` (with number), `offseason`   |
| `teamGame`              | the team's result in the closed week, or `bye` / `out` |
| `done`                  | the target is reached and the mark is cleared          |
| `ms`                    | the step's duration                                    |
