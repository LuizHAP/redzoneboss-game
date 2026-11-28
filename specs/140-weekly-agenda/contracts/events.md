# Contract: Events and Charts

Each event is one entry in `packages/website/lib/analytics/eventProperties.ts` (its properties, in
`BrowserEventProperties`) and one in `eventCatalog.ts` (source `browser`, description). Both are sent
only through `trackEvent` (`@/lib/analytics/trackEvent`). Neither carries an email, a name or a
username. Tests assert the properties with `toEqual`.

```ts
export type AgendaItemType =
  | 'first_game'
  | 'game'
  | 'press'
  | 'trades'
  | 'renewals'
  | 'draft'
  | 'roster_cut'
  | 'job';
```

## `agenda_shown` (browser, new)

Sender: `useAgendaShown` in `AgendaCard`.

```ts
agenda_shown: {
  item_count: number; // agenda.items.length, 0 to 5
  pending_count: number; // agenda.pendingCount, before the cut
  top_item: AgendaItemType | null; // agenda.items[0]?.type ?? null
  first_game: boolean; // agenda.items.some((item) => item.type === 'first_game')
  week: number; // snapshot.season.currentWeek
}
```

When:

| Situation                                                      | Sent                                                   |
| -------------------------------------------------------------- | ------------------------------------------------------ |
| The Central shows with a fresh read (a visit)                  | once                                                   |
| The week advances while the Central stays open                 | once more                                              |
| A press answer, or any other render of the same week           | no                                                     |
| The Central restored by the back button (stale read on screen) | no; once after the refresh, when the card mounts again |
| No season (`HqNoSeason`), read failed (`HqError`), loading     | no                                                     |

Catalog description: "The Central's This week agenda was shown: once per visit and once more when the
week advances, with how many items show and how many were pending before the cut of five".

## `agenda_item_opened` (browser, new)

Sender: `AgendaLinkRow` (click) and `AgendaPressRow` (open while unanswered).

```ts
agenda_item_opened: {
  item: AgendaItemType;
  position: number; // 1 to 5, the item's place among the pending rows
  item_count: number; // pending rows, the pill's count (an answered press is left out)
}
```

Catalog description: "An item of the Central's This week agenda was opened, with its type and
position".

## `feature_used` (unchanged)

| Item type                            | `feature_used` on click   |
| ------------------------------------ | ------------------------- |
| `trades`                             | `central.trade_proposals` |
| `renewals`                           | `central.renewals`        |
| `draft`                              | `central.draft`           |
| `roster_cut`                         | `central.roster_cut`      |
| `job`                                | `central.job`             |
| `game`, `first_game`, `press` (open) | none                      |

`PressBlock` keeps `feature_used: press_conference` on an answer and `PressViewTracker` keeps
`press_question_viewed`. In `featureCatalog.ts`, the five `central.*` descriptions say "The Central's
agenda row that …" instead of "decisions strip row"; the names stay.

## Charts, "Redzone · Engajamento"

Declared in `lib/analytics/dashboards/agendaCharts.ts` as `AGENDA_CHARTS`, spread into
`ENGAGEMENT_DASHBOARD.charts` right after `central_clicks_by_destination`.

```ts
trendsChart(
  {
    key: 'agenda_seen_and_followed',
    name: 'Pauta da semana vista e seguida',
    description:
      'Técnicos que viram a pauta da Central e técnicos que abriram um item dela, por dia.',
  },
  {
    series: [
      { event: 'agenda_shown', math: 'dau', label: 'Viram' },
      { event: 'agenda_item_opened', math: 'dau', label: 'Abriram um item' },
    ],
  }
);
trendsChart(
  {
    key: 'agenda_items_opened',
    name: 'Itens da pauta abertos',
    description: 'Itens da pauta abertos por tipo, nos últimos 90 dias.',
  },
  {
    series: [{ event: 'agenda_item_opened' }],
    breakdown: 'item',
    display: 'ActionsBarValue',
    dateFrom: '-90d',
  }
);
funnelChart(
  {
    key: 'agenda_first_game_funnel',
    name: 'Pauta: da primeira partida ao jogo terminado',
    description: 'Quem viu "Play your first game", abriu o item e terminou um jogo em até 7 dias.',
  },
  {
    steps: [
      { event: 'agenda_shown', properties: { first_game: true } },
      { event: 'agenda_item_opened', properties: { item: 'first_game' } },
      'game_finished',
    ],
    windowDays: 7,
  }
);
trendsChart(
  {
    key: 'agenda_by_pending_count',
    name: 'Pautas por número de pendências',
    description:
      'Pautas mostradas por número de pendências antes do corte de cinco: acima de 5, itens ficaram de fora.',
  },
  { series: [{ event: 'agenda_shown' }], breakdown: 'pending_count', display: 'ActionsBarValue' }
);
```

`central_clicks_by_destination` keeps its query; its description becomes: "Cliques de cada linha da
pauta da semana da Central (antes, a faixa Your decisions), para ver qual os técnicos seguem e
comparar com as semanas antes da versão."

Note: `game_finished` is sent for games finished by snap or by "simulate the rest". A first game
finished by instant simulation (advancing the week) reaches the funnel's second step but not its
third.

## Tests that guard this contract

- `catalogCoverage.test.ts`: both events are described and charted.
- `agendaCharts.test.ts` (new): each chart's series, filters, breakdown and window.
- `existingDashboards.test.ts`: its snapshot is updated on purpose; the diff holds only the four
  new engagement charts.
- The card, row and hook tests assert each `trackEvent` call with `toEqual`.
