# Contract: events and the feature

Constitution VI. Each event is one entry in `packages/website/lib/analytics/eventProperties.ts`, one
in `eventCatalog.ts` and one call, sent only through `captureServerEvent`
(`@game/server/analytics/captureServerEvent`), after the response and with the account's id,
`is_admin`, `invited` and `team_id`. Nothing else calls PostHog (`noRawCapture.test.ts`). No event
carries an email, a username, a league name or a code.

## `eventProperties.ts` (`ServerEventProperties`)

```ts
league_created: {
  group_id: string;
  deadline_hour: number;
}
league_club_taken: {
  group_id: string;
  humans: number;
  after_start: boolean;
}
league_started: {
  group_id: string;
  humans: number;
}
league_ready_set: {
  group_id: string;
  week: number;
  ready: boolean;
  game_played: boolean;
}
league_week_closed: {
  group_id: string;
  week: number;
  via: 'all_ready' | 'deadline' | 'owner';
  humans: number;
  humans_ready: number;
  ai_played: number;
}
```

And the two existing ones gain an optional flag:

```ts
group_created: { group_id: string; groups_of_account: number; league?: boolean };
group_joined: { group_id: string; via: 'code' | 'link'; member_count: number; league?: boolean };
```

`deadline_hour` is the hour 0 to 23 in the owner's zone (`Math.floor(minutes / 60)`), never the zone.
Creating a league sends `league_created` and **no** `group_created` (spec Measurement). Joining a
league's group sends `group_joined` with `league: true`, then taking a club sends `league_club_taken`.
`humans` counts seats after the change. `league_ready_set.game_played` is whether the member's own
game was already final when the flag was set. `ai_played` is `ai_team_ids.length`.

## `eventCatalog.ts`

```ts
league_created: {
  source: 'server',
  description: "A coach created a friends league, with the hour of its daily deadline in the owner's time zone",
},
league_club_taken: {
  source: 'server',
  description: 'A coach took a free club in a friends league, with how many humans hold a club after it and whether the league had already started',
},
league_started: {
  source: 'server',
  description: "The owner started a friends league, with how many humans it began with",
},
league_ready_set: {
  source: 'server',
  description: 'A member marked or cleared "ready" for the league\'s week, with the week and whether their own game was already played',
},
league_week_closed: {
  source: 'server',
  description: 'A friends league closed a week, by everyone being ready, by the deadline or by the owner, with how many humans it had, how many were ready and for how many the AI played',
},
```

`group_created` and `group_joined` keep their descriptions. None has `offDashboard`: all five are
charted (`contracts/dashboard.md`).

## `featureCatalog.ts`

```ts
friends_league: "The league's week card opening",
```

Sent as `feature_used` with `feature: 'friends_league'` when the Central renders the league's week
card (once per page view, through the existing feature tracker).

## Where each is sent

| Event                | File                                                                                                     | When                                                                                                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `league_created`     | `G/server/actions/leagues/createLeague.ts`                                                               | after the transaction commits                                                                                                            |
| `league_club_taken`  | `createLeague.ts` (the owner's seat) and `takeClub.ts`                                                   | after the seat is inserted                                                                                                               |
| `league_started`     | `G/server/actions/leagues/startLeague.ts`                                                                | after the world is built                                                                                                                 |
| `league_ready_set`   | `G/server/actions/leagues/setReady.ts`                                                                   | after the flag is written                                                                                                                |
| `league_week_closed` | the code that won the claim: `setReady.ts` (all ready), `healOverdueLeagueWeek.ts`, the route (deadline) | once per closing; the cron and the heal have no player of their own, so they send it with the league owner's account (`readLeagueOwner`) |
| `group_joined` flag  | `G/server/actions/groups/joinGroup.ts`                                                                   | when the group has a league                                                                                                              |

A chained close (R10) sends one `league_week_closed` per week closed. A request that loses the claim
sends nothing.

## Tests

Server tests read `serverEventsForTest('<event>')` with exact properties; one test per event, one for
the absence of `group_created` on a league, one that a lost claim sends nothing, and the catalog
tests (`catalogCoverage.test.ts`, the scan that no property is an email or name).
