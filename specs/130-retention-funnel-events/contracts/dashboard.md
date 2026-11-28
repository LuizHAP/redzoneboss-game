# Contract: The retention funnel dashboard and the chart builders

## Dashboard

`packages/website/lib/analytics/dashboards/retentionFunnelDashboard.ts`, appended to `DASHBOARDS`
in `dashboardDefinitions.ts`:

```ts
{ key: 'retention_funnel', name: 'Redzone · Funil de retenção',
  description: 'De onde vêm os jogadores novos, até onde vão e se voltam.', charts: [...] }
```

| Key                         | Builder          | Query (essentials)                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `funnel_by_source`          | `funnelChart`    | steps `$pageview`, `account_created`, `franchise_chosen`, `play_called` with `{ first_of_game: true }`, `game_finished`; ordered; window 7 days; last 30 days; `breakdownFilter: { breakdown: '$session_entry_utm_source', breakdown_type: 'event' }` (corrected after review: PostHog's funnel runner reads only the single `breakdown` and `breakdown_type`, not `breakdowns`); `funnelsFilter.breakdownAttributionType: 'first_touch'` |
| `return_by_day_by_source`   | `retentionChart` | period `Day`, `totalIntervals: 8` (day 0 and days 1 to 7); `targetEntity` `account_created`; `returningEntity` `$pageview` with `properties: [{ key: '$pathname', value: '^/play(/\|$)', operator: 'regex', type: 'event' }]`; `retention_first_time`; breakdown `{ property: '$initial_utm_source', type: 'person' }`; `modifiers.personsOnEventsMode: 'person_id_override_properties_joined'`                                           |
| `session_duration_median`   | `trendsChart`    | `session_ended`, `math: 'median'`, `math_property: 'duration_seconds'`, by day                                                                                                                                                                                                                                                                                                                                                            |
| `sessions_by_last_screen`   | `trendsChart`    | `session_ended`, total, breakdown `last_screen`, `ActionsBarValue`                                                                                                                                                                                                                                                                                                                                                                        |
| `accounts_by_stored_source` | `trendsChart`    | `account_created`, total, breakdown `utm_source`, `ActionsBar` (one series with no source until the switch is on)                                                                                                                                                                                                                                                                                                                         |

Every chart keeps `filterTestAccounts: true` (through `chart()`). Chart names and descriptions are
in Portuguese, as the other dashboards have them:

- `funnel_by_source`: "Do visitante ao primeiro jogo, por fonte" / "Visitantes que criam conta,
  escolhem o time, recebem a primeira jogada e terminam um jogo em até 7 dias, pela fonte da
  primeira página."
- `return_by_day_by_source`: "Voltam ao jogo nos 7 dias seguintes, por fonte" / "Das contas
  criadas, quantas abriram o jogo em cada um dos 7 dias seguintes, pela fonte da primeira visita."
- `session_duration_median`: "Duração mediana da visita ao jogo" / "Mediana, em segundos, das
  visitas ao jogo que terminaram em cada dia."
- `sessions_by_last_screen`: "Onde as visitas param" / "Visitas ao jogo pela última tela vista."
- `accounts_by_stored_source`: "Contas criadas pela origem guardada" / "Contas novas pela fonte
  da primeira visita guardada na conta; enquanto a origem estiver desligada, todas aparecem numa só
  barra, sem fonte." (Corrected after review: while the switch is off the chart shows one series
  with no source, not an empty chart.)

`catalogCoverage.test.ts` finds the events of the retention entities through
`{ type: 'events', id }`; `chart.events` lists exactly the events each query asks for.

## Builder changes (`chartQueries.ts`, `types.ts`, new `chartFilters.ts`)

```ts
// types.ts
export type ChartPropertyValue = string | boolean | { regex: string };
export interface ChartStep { event: EventName; properties?: Record<string, ChartPropertyValue> }
export interface ChartBreakdown { property: string; type: 'event' | 'person' }
export interface TrendSeries { /* as today */ math?: 'total' | 'dau' | 'sum' | 'median'; properties?: Record<string, ChartPropertyValue> }

// chartFilters.ts
export function propertyFilters(properties: Record<string, ChartPropertyValue>): PropertyFilter[];
// string | boolean -> { key, value, operator: 'exact', type: 'event' }   (today's trends output)
// { regex }        -> { key, value: regex, operator: 'regex', type: 'event' }

// chartQueries.ts
funnelChart(text, { steps: (EventName | ChartStep)[]; windowDays: number; breakdown?: ChartBreakdown });
retentionChart(text, {
  start: EventName;
  back: EventName | ChartStep;
  breakdown?: ChartBreakdown;
} & ({ weeks: number } | { days: number }));
```

Guarantees:

- Every chart already declared builds an identical query. `existingDashboards.test.ts` snapshots
  the queries of the acquisition, engagement and retention dashboards. Its snapshot is recorded on
  the unchanged builders, before any builder edit, and must not change afterwards.
- A step or series without properties writes no `properties` key. A chart without a breakdown
  writes no `breakdownFilter`, no `breakdownAttributionType` and no `modifiers`.
- A funnel writes its breakdown as `breakdownFilter: { breakdown, breakdown_type }`, the only shape
  PostHog's funnel runner reads; trends and retention keep `breakdownFilter.breakdowns`
  (corrected after review).
- A person breakdown on a retention chart adds
  `modifiers: { personsOnEventsMode: 'person_id_override_properties_joined' }` (`research.md` R4).
