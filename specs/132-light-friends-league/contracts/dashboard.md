# Contract: dashboard charts

Four charts on "Redzone · Engajamento" (`ENGAGEMENT_DASHBOARD`,
`packages/website/lib/analytics/dashboards/engagementDashboard.ts`), declared in a new file
`packages/website/lib/analytics/dashboards/groupCharts.ts` the way `agendaCharts.ts` is, and spread
into the dashboard's `charts` after `...COACHING_CHARTS` with `...GROUP_CHARTS`. Text in Portuguese,
like every chart. Built with `trendsChart` and `funnelChart` (`chartQueries.ts`), which set
`filterTestAccounts: true`; keys match `^[a-z_.]+$` and are unique across dashboards.

| Key                           | Name                                                 | Description                                                                       | Query                                                                                                                                    |
| ----------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `groups_created_joined_daily` | Grupos: criados, entradas e convites abertos por dia | Grupos criados, entradas em grupos e convites abertos, por dia.                   | trends, three series: `group_created` "Criados", `group_joined` "Entradas", `group_invite_opened` "Convites abertos"; line, last 30 days |
| `group_joins_by_via`          | Entradas em grupos por forma                         | Entradas digitando o código contra entradas pelo link do convite.                 | trends, `group_joined`, breakdown `via`, `ActionsBarValue`                                                                               |
| `group_invite_to_join_funnel` | Do convite à entrada no grupo                        | Quem abriu um link de convite e entrou no grupo pelo link em até 7 dias.          | funnel, steps `group_invite_opened`, `{ event: 'group_joined', properties: { via: 'link' } }`, window 7 days                             |
| `group_size_at_join`          | Tamanho dos grupos ao entrar                         | Quantos membros o grupo tinha depois de cada entrada: mostra se os grupos enchem. | trends, `group_joined`, breakdown `member_count`, `ActionsBarValue`                                                                      |

The four charts cover the three new events (`catalogCoverage.test.ts`: an event on no chart fails
unless it gives an `offDashboard` reason). `feature_used` is already on a chart.

`existingDashboards.test.ts.snap` holds every engagement chart's query, so it is updated on purpose
(`vitest -u`) and its diff must be exactly these four insertions; `groupCharts.test.ts` asserts each
chart's series, breakdown, display and window.

After the merge, `/finish-issue` runs `/sync-dashboards`, which writes them to Redzone's PostHog.
