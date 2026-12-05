# Contract: events, demo mode and charts

`W/` is `packages/website/`, `G/` is `packages/website/game/`. All three events are browser events
sent only through `trackEvent` (`@/lib/analytics/trackEvent`), from `G/lib/demoGame/demoEvents.ts`.
Nothing is sent without `NEXT_PUBLIC_POSTHOG_KEY`; the demo behaves the same. The visitor has no
account, so no event carries an account id or an email, and PostHog merges the anonymous id at
sign-in (spec 130).

## Properties (`W/lib/analytics/eventProperties.ts`, in `BrowserEventProperties`)

```ts
demo_started: NoProperties;
demo_finished: {
  home_score: number;
  away_score: number;
  how: 'played' | 'simulated';
}
demo_signup_clicked: NoProperties;
```

## Catalog (`W/lib/analytics/eventCatalog.ts`, all `source: 'browser'`)

| Event                 | Description                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------ |
| `demo_started`        | A visitor's demo match began: the server answered the first step                                 |
| `demo_finished`       | A demo match ended at the first quarter's clock, with the score and how it was played to the end |
| `demo_signup_clicked` | A visitor tapped the sign-up button at the end of the demo                                       |

No `offDashboard`: all three are on a chart.

## Triggers

| Moment                                                      | Event                 | Properties                                    | Sent from                           |
| ----------------------------------------------------------- | --------------------- | --------------------------------------------- | ----------------------------------- |
| `startDemo` answered ok                                     | `demo_started`        | none                                          | `useDemoStart` through `demoEvents` |
| the final shows (once per game)                             | `demo_finished`       | `home_score`, `away_score`, `how`             | `DemoInvite` on mount               |
| the invite's sign-up button is tapped (not "Jogar de novo") | `demo_signup_clicked` | none; `sendInstantly: true` (the page leaves) | `DemoInvite`                        |

`how` is `simulated` when `askDemoFinish` ran for the game (Sim to End, or the game's own "finish"),
else `played`. A refused start sends nothing; a visit that leaves in the middle sent only
`demo_started`.

## Demo mode (`W/lib/analytics/demoMode.ts`)

```ts
function enterDemoMode(): () => void; // returns the function that leaves it
function isSilencedByDemo(event: string): boolean;
```

While in demo mode `isSilencedByDemo` is true for every event except `$pageview`, `demo_started`,
`demo_finished` and `demo_signup_clicked`; `trackEvent` returns before capturing. `DemoScreen`
enters on mount and leaves on unmount. The events it silences include `live_paused`,
`live_speed_changed`, `fourth_down_decision`, `live_coach_decides_toggled`, `live_play_replayed`,
`feature_used` and `session_ended`, and any later event of the live screen. Real games are
untouched: demo mode is off whenever the demo screen is not mounted.

## Charts (`W/lib/analytics/dashboards/retentionFunnelDashboard.ts`, "Redzone · Funil de retenção")

| Key                | Type   | Name                   | Query                                                                                                                                                                     |
| ------------------ | ------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `demo_to_account`  | funnel | Da demo à conta criada | steps `$pageview` (`$pathname` `/demo`), `demo_started`, `demo_finished`, `demo_signup_clicked`, `account_created`; 7 days; breakdown `$session_entry_utm_source` (event) |
| `demo_how_it_ends` | trends | Como a demo termina    | series `demo_finished`, breakdown `how`, display `ActionsBarValue`                                                                                                        |

Descriptions (Portuguese, as the other charts'): "Visitantes que abrem a demo, começam, terminam o
quarto, tocam em criar conta e criam a conta em até 7 dias, pela fonte da primeira página." and
"Demos terminadas, por jogadas até o fim ou simulação até o fim." `catalogCoverage.test.ts` passes
with the three events charted; `existingDashboards.test.ts` and its snapshot are untouched.

## Reading the funnel

The first step counts every `/demo` page view, including a refused start and a bot with a browser;
the drop to `demo_started` is the refusals and the people who leave before the answer. The links to
share should end in `?utm_source=itch`, `hn` or `ph`, so the breakdown names them
(`quickstart.md` section 4).
