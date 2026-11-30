# Contract: Injury Analytics

## Events (`packages/website/lib/analytics/`)

```ts
// eventProperties.ts
player_injured: {
  position: string;
  weeks: number | 'season';
  starter: boolean;
}
roster_status_changed: {
  status: string;
  position: string;
  injured: boolean;
}
```

```ts
// eventCatalog.ts
player_injured: { source: 'server', description: "A player of the coach's team was hurt in a game" },
// roster_status_changed keeps its entry; its description gains "and whether the player was injured"
```

```ts
// featureCatalog.ts
'roster.injured_player': "The Roster's modal of an injured player opening",
```

## Senders

- `player_injured`: `captureServerEvent(player, 'player_injured', {...})` in `playSnap.ts` and
  `finishGame.ts`, once per `LiveInjuryView` of the response with `teamId === player.teamId`.
- `roster_status_changed`: `setPlayerStatus.ts`, `injured` from the player's open injury before the move.
- `feature_used`: `trackEvent('feature_used', { feature: 'roster.injured_player' })` when the modal of a hurt player opens (browser).

## Dashboard (`dashboards/engagementDashboard.ts`)

- `player_injuries_by_weeks`: `player_injured`, breakdown `weeks`, `ActionsBarValue`.
- `roster_ir_moves_by_injury`: `roster_status_changed`, breakdown `injured`, `ActionsBarValue`
  (the existing status chart stays).
- `news_filters_by_type` already counts `injury` through `news_filtered.type`.

`catalogCoverage.test.ts` stays green because `player_injured` is on a chart. After the merge,
`/finish-issue` runs `/sync-dashboards`.
