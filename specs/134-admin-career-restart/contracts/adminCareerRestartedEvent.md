# Contract: the `admin_career_restarted` event

Server event, sent with `captureServerEvent(player, 'admin_career_restarted', properties)` after the delete committed, by `deleteOwnCareers` (restart, change team) and by `resetSeason`.

| Property                 | Type                                           | Value                                                                                        |
| ------------------------ | ---------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `tool`                   | `'restart' \| 'change_team' \| 'reset_season'` | the tool that ran                                                                            |
| `career_id`              | string                                         | the deleted active career's id                                                               |
| `team_id`                | string                                         | the active career's team; for `reset_season` the same team, which the new career starts with |
| `careers_deleted`        | number                                         | the active career plus the ended ones                                                        |
| `from_year`, `from_week` | number                                         | where the active career was                                                                  |

Person properties come from `captureServerEvent` (`is_admin`, `invited`, `team_id`); the account id, never the email.

Catalog (`packages/website/lib/analytics/eventCatalog.ts`):

```ts
admin_career_restarted: {
  source: 'server',
  description: 'An admin deleted their career from the Central: restart, change team or reset season',
  offDashboard: 'An admin tool: the dashboards filter admin accounts out, so it is read in the event list',
},
```

Types go in `eventProperties.ts` (`ServerEventProperties`). No feature in `featureCatalog.ts`; no dashboard change; `catalogCoverage.test.ts` stays green through `offDashboard`.
