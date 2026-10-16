# Contract: Paths on the Live Responses

Two endpoints change, additively. Yard lines are the team's own that ran the play: 0 its goal line,
100 the other's, -10 to 110 across both end zones (`@endzone/shared/types/playPath`).

## `POST /api/simulation/game/:id/play`

`data.followUps[]` (`FollowUpPlayView`): `path` stops being `null` for these:

```jsonc
// Extra point, good
{ "playType": "extra_point", "result": "extra_point_good", "team": "home", "points": 1,
  "scoringTeam": "home", "highlight": null, "quarter": 2,
  "path": { "segments": [{ "kind": "kick", "from": 78, "to": 110, "team": "offense" }] } }

// Extra point, missed
{ "playType": "extra_point", "result": "extra_point_missed", "team": "away", "points": 0,
  "highlight": null, "quarter": 3,
  "path": { "segments": [{ "kind": "kick", "from": 78, "to": 110, "team": "offense", "side": "left" }] } }

// Two-point try, good (failed: "path": null)
{ "playType": "two_point_conversion", "result": "two_point_good", "team": "home", "points": 2,
  "scoringTeam": "home", "highlight": { "kind": "two_point", "label": "2-PT CONVERSION" }, "quarter": 4,
  "path": { "segments": [{ "kind": "ground", "from": 98, "to": 100, "team": "offense" }] } }
```

`data.play` (`LivePlayView`) is unchanged.

## `POST /api/simulation/game/:id/kickoff`

`data.kickoff` (`LiveKickoff`) gains `path`, the same shape as a kickoff follow-up's; a return runs
from where the kick came down to the line the receiving team starts on (research D6):

```jsonc
{
  "kickDistance": 68,
  "returnYards": 27,
  "isTouchback": false,
  "isReturnTouchdown": false,
  "startingYardLine": 27,
  "kickingTeam": "away",
  "receivingTeam": "home",
  "description": "…",
  "highlight": null,
  "path": {
    "segments": [
      { "kind": "kick", "from": 35, "to": 103, "team": "offense" },
      { "kind": "ground", "from": 103, "to": 73, "team": "defense" },
    ],
  },
}
```

## Compatibility

- Every new field is optional on the website (`path?: PlayPath | null`), so a website ahead of the
  backend draws today's replays, and a backend ahead of the website sends fields nobody reads.
- Nothing is stored: the `plays` rows keep their columns and values.
