# Contract: dashboard charts

Four charts on "Redzone · Engajamento" (`ENGAGEMENT_DASHBOARD`,
`packages/website/lib/analytics/dashboards/engagementDashboard.ts`), declared in a new file
`packages/website/lib/analytics/dashboards/ideaCharts.ts` the way `agendaCharts.ts` is (and RED-132's
`groupCharts.ts`), and spread into the dashboard's `charts` after `...AGENDA_CHARTS` with
`...IDEA_CHARTS`. Text in Portuguese, like every chart. Built with `trendsChart` and `funnelChart`
(`chartQueries.ts`), which set `filterTestAccounts: true`; keys match `^[a-z_.]+$` and are unique across
dashboards.

| Key                             | Name                                                      | Description                                                        | Query                                                                                                                                           |
| ------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `ideas_viewed_sent_voted_daily` | Mural de ideias: visitas, ideias enviadas e votos por dia | Visitas ao mural, ideias enviadas e votos dados, por dia.          | trends, three series: `ideas_viewed` "Visitas", `idea_submitted` "Ideias enviadas", `idea_voted` with `voted: true` "Votos"; line, last 30 days |
| `idea_votes_added_removed`      | Votos e votos desfeitos                                   | Votos dados contra votos desfeitos, por dia.                       | trends, `idea_voted`, breakdown `voted`, line, last 30 days                                                                                     |
| `idea_votes_by_status`          | Votos por status da ideia                                 | Votos nas ideias por status: mostra o que os jogadores acompanham. | trends, `idea_voted` with `voted: true`, breakdown `status`, `ActionsBarValue`                                                                  |
| `ideas_board_to_vote_funnel`    | Do mural ao voto                                          | Quem abriu o mural e deu um voto em até 7 dias.                    | funnel, steps `ideas_viewed`, `{ event: 'idea_voted', properties: { voted: true } }`, window 7 days                                             |

The share of ideas sent as anonymous is read from `idea_submitted`'s `anonymous` (a breakdown the owner
can add in PostHog; the spec's "Reading the effect" asks for the share, so the first chart's
"Ideias enviadas" series is the one to break down). The four charts cover the three new events
(`catalogCoverage.test.ts`: an event on no chart fails unless it gives an `offDashboard` reason).
`feature_used` is already on a chart.

`existingDashboards.test.ts.snap` holds every engagement chart's query, so it is updated on purpose
(`vitest -u`) and its diff must be exactly these four insertions (on top of RED-132's four if that PR
is merged first); `ideaCharts.test.ts` asserts each chart's series, filter, breakdown, display and
window, and the position of the four charts after the agenda's.

After the merge, `/finish-issue` runs `/sync-dashboards`, which writes them to Redzone's PostHog.
