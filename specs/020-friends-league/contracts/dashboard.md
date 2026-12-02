# Contract: dashboard charts

Four charts on "Redzone · Engajamento" (`ENGAGEMENT_DASHBOARD`,
`packages/website/lib/analytics/dashboards/engagementDashboard.ts`), declared in a new file
`packages/website/lib/analytics/dashboards/leagueCharts.ts` the way `groupCharts.ts` is, and spread
into the dashboard's `charts` with `...LEAGUE_CHARTS`. Text in Portuguese, like every chart. Built
with `trendsChart` and `funnelChart` (`chartQueries.ts`), which set `filterTestAccounts: true`; keys
match `^[a-z_.]+$` and are unique across dashboards.

| Key                      | Name                                                            | Description                                                                                                                  | Query                                                                                                                                                 |
| ------------------------ | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `league_activity_daily`  | Ligas com amigos: criadas, iniciadas e semanas fechadas por dia | Ligas criadas, ligas iniciadas e semanas fechadas, por dia.                                                                  | trends, three series: `league_created` "Criadas", `league_started` "Iniciadas", `league_week_closed` "Semanas fechadas"; line, last 30 days           |
| `league_week_close_via`  | Como a semana fecha                                             | Semanas fechadas por todos prontos, pelo prazo ou pelo dono: mostra se os amigos marcam pronto ou o prazo faz o trabalho.    | trends, `league_week_closed`, breakdown `via`, `ActionsBarValue`                                                                                      |
| `league_creation_funnel` | Da liga criada à primeira semana fechada                        | Liga criada, segundo técnico com clube, liga iniciada e primeira semana fechada, em até 14 dias.                             | funnel, steps `league_created`, `{ event: 'league_club_taken', properties: { humans >= 2 } }`, `league_started`, `league_week_closed`, window 14 days |
| `league_humans_ready`    | Prontos por semana                                              | Técnicos na liga contra técnicos prontos em cada fechamento, e quantos a IA jogou: mostra com que frequência um amigo falta. | trends, `league_week_closed`, math average of `humans`, of `humans_ready` and of `ai_played`; line, last 30 days                                      |

The four charts cover the five new events (`league_club_taken` is a funnel step, `league_ready_set`
is the lead measure: it goes on `league_humans_ready` as a fourth series, count per day, "Marcações
de pronto"). `catalogCoverage.test.ts` passes without an `offDashboard`. `feature_used` is already
on a chart.

`group_created` and `group_joined` keep their charts; the new `league` property is not charted (the
spec asks for none).

`existingDashboards.test.ts.snap` holds every engagement chart's query, so it is updated on purpose
(`vitest -u`) and its diff must be exactly these insertions; `leagueCharts.test.ts` asserts each
chart's series, breakdown, math, display and window.

After the merge, `/finish-issue` runs `/sync-dashboards`, which writes them to Redzone's PostHog.
