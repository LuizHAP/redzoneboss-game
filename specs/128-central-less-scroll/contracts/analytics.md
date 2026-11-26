# Contract: measurement (constitution VI)

Files are under `packages/website/lib/analytics/`. All events keep their sender rules: browser
events through `trackEvent`, server events through `captureServerEvent`. Nothing else calls PostHog
(`noRawCapture.test.ts`).

## Events

| Event                                                | Change                                                                                                                                                                                                                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `feature_used`                                       | the strip's links send it through `HqLink` with the feature of their row (below)                                                                                                                                                                             |
| `press_question_viewed`                              | kept, browser; sent once per question when the strip's press row first shows. Description in `eventCatalog.ts` becomes "A pending press conference question was shown on the Central's decisions strip, with its kind". Still `offDashboard` with its reason |
| `press_answered`, `press_question_expired`           | unchanged, server                                                                                                                                                                                                                                            |
| `news_viewed`                                        | kept. Description loses "from the Central": "The league news page was opened, from the career bar or from an old Central link, with the number of items shown". `NewsViewSource` keeps `'central'` (`?from=central` stays valid, FR-016)                     |
| `news_item_opened`                                   | **removed** from `eventCatalog.ts` and `eventProperties.ts`: its only sender, `newsBlockItem.tsx`, is deleted                                                                                                                                                |
| `job_status_viewed`                                  | kept. Description: "The player's job security was shown on the job page, with the job status". `JobViewSource` becomes `'job_page'` (its sender `JobBlock` is deleted); the Job tab opens the job page and sends it                                          |
| `week_advanced`, `game_started`, `week_recap_viewed` | unchanged (the week card)                                                                                                                                                                                                                                    |

No event is added.

## Features (`featureCatalog.ts`, counted by `feature_used`)

| Feature                                                                                                                                      | Change                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `central.roster_cut`                                                                                                                         | **added**: "The Central's decisions strip row that links a roster over the limit to the roster"         |
| `central.trade_proposals`                                                                                                                    | kept key; description "The Central's decisions strip row that links the trade offers to the Trades tab" |
| `central.renewals`                                                                                                                           | kept key; description "The Central's decisions strip row that links the renewals to the renewals page"  |
| `central.draft`                                                                                                                              | kept key; description "The Central's decisions strip row that links the draft to the draft page"        |
| `central.job`                                                                                                                                | kept key; description "The Central's decisions strip row that warns of the job and links the job page"  |
| `central.news`                                                                                                                               | **removed** (its block is deleted)                                                                      |
| `central.market`                                                                                                                             | **removed** (its block is deleted)                                                                      |
| `central.roster_pulse`                                                                                                                       | **removed** (its block is deleted)                                                                      |
| `central.team_calendar`                                                                                                                      | **removed** (the `Full schedule` link is deleted)                                                       |
| `central.division_table`, `central.offseason_summary`, `central.bracket`, `central.no_games`, `central.simulate_rest`, `central.watch_games` | unchanged                                                                                               |
| `press_conference`                                                                                                                           | unchanged: sent by `PressBlock` on a successful answer                                                  |
| `news`, `job_security`, `market`, `market.trades`, `draft`, `renewals`                                                                       | unchanged: they already count the tabs' own openings                                                    |

## Dashboard (`dashboards/engagementDashboard.ts`, "Redzone · Engajamento")

| Chart (key)                                                      | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `news_central_follow` "Notícias da Central seguidas"             | **removed**; its test case in `engagementDashboard.test.ts` goes with it. The News tab's visits are on `news_views_daily` ("Visitas à página de notícias"), which does not change                                                                                                                                                                                                                                                                                                                                                                                        |
| `central_clicks_by_destination` "Cliques da Central por destino" | **added**: a trends chart, display `ActionsBarValue`, one series per strip destination: `feature_used` filtered `feature = central.trade_proposals` (label "Ofertas de troca"), `central.renewals` ("Renovações"), `central.draft` ("Draft"), `central.roster_cut` ("Corte do elenco"), `central.job` ("Cargo"). Description: "Cliques de cada linha da faixa Your decisions da Central, para ver qual os técnicos seguem e comparar com as semanas antes da versão." Math `total`. The filter is `exact` on `feature` because `chartQueries.ts` offers no prefix filter |
| `job_status_viewed_daily` "Cargo visto por dia"                  | unchanged (breaks down by `status`); the `central` source value stops appearing                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `features_used` "Recursos usados"                                | unchanged; keeps counting the strip's features and the pages' openings                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| press charts, `week_recap_viewed`, `playoff_*`                   | unchanged                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

`catalogCoverage.test.ts` must stay green: `news_item_opened` leaves the catalog and the chart
together; no event is left on no chart without an `offDashboard` reason.

## After the merge

`/finish-issue` runs `/sync-dashboards` because the dashboards changed.

## Limit

Nothing measures the scroll. The two answers the owner wants come from the page-opening counts of
Market, Draft, Renewals, News and Job staying level after the release (SC-006) and from the chart
"Cliques da Central por destino". A scroll-depth event can come later if that is not enough.
