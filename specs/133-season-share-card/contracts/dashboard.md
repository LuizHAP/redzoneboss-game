# Contract: Charts on "Redzone · Aquisição"

Appended to `ACQUISITION_DASHBOARD.charts` in
`packages/website/lib/analytics/dashboards/acquisitionDashboard.ts`, after `site_links_clicked`.
Names and descriptions in Portuguese, like the dashboard's other charts. All charts get
`filterTestAccounts: true` from the builder.

```ts
trendsChart(
  {
    key: 'season_cards',
    name: 'Cards da temporada',
    description:
      'Cards criados, compartilhados e apagados por dia, e visitantes que abriram o link de um card.',
  },
  {
    series: [
      { event: 'card_generated', label: 'Criados' },
      { event: 'card_shared', label: 'Compartilhados' },
      { event: 'card_deleted', label: 'Apagados' },
      { event: 'card_link_opened', math: 'dau', label: 'Visitantes do link', properties: { is_owner: false } },
    ],
  }
),
trendsChart(
  {
    key: 'season_cards_shared_by_method',
    name: 'Cards compartilhados por método',
    description: 'Downloads e links copiados dos cards da temporada, por dia.',
  },
  { series: [{ event: 'card_shared' }], breakdown: 'method', display: 'ActionsBar' }
),
funnelChart(
  {
    key: 'season_card_to_account',
    name: 'Do card à conta',
    description:
      'Visitantes que abriram o link de um card e criaram a conta em até 7 dias.',
  },
  {
    steps: [{ event: 'card_link_opened', properties: { is_owner: false } }, 'account_created'],
    windowDays: 7,
  }
),
```

Tests:

- `acquisitionDashboard.test.ts` (new): the three keys exist in this order at the end; the first
  chart's four series, the `dau` and the `is_owner: false` filter on the opened series; the second
  chart's `method` breakdown; the funnel's two steps, the filter on the first and the 7-day window.
- `catalogCoverage.test.ts` (unchanged): passes with the four card events charted.
- `existingDashboards.test.ts` (unchanged code): its snapshot is regenerated on purpose; the
  `.snap` diff adds the three entries to `acquisition` and changes nothing else.

After the merge, `/finish-issue` runs `/sync-dashboards`, which writes the charts to Redzone's
PostHog. The retention funnel dashboard (RED-130) already splits by first-visit source, where
`card` appears without a change.
