# Contract: events, features and charts

`W/` is `packages/website/`. All three events are browser events sent only through `trackEvent`
from `G/lib/guidedGame/guidedGameEvents.ts` (`packages/website/game/lib/guidedGame/`). Nothing is
sent without `NEXT_PUBLIC_POSTHOG_KEY`; the trail behaves the same.

## Properties (`W/lib/analytics/tutorialEventProperties.ts`)

```ts
export interface TutorialEventProperties {
  tutorial_shown: { tutorial: string; replay: boolean };
  /** `step_number` counts from 1. */
  tutorial_step_completed: {
    tutorial: string;
    step: string;
    step_number: number;
    steps_total: number;
    replay: boolean;
  };
  tutorial_skipped: { tutorial: string; step: string; step_number: number; replay: boolean };
}
```

Values sent by the trail: `tutorial: 'first_game'`; `step` one of `snap`, `play_call`,
`fourth_down`, `speed` with `step_number` 1, 2, 3, 4 in that order; `steps_total: 4`;
`replay: true` only when the page read `guidedGame: 'replay'`.

## Triggers

| Moment                                             | Event                     | Properties                                                     |
| -------------------------------------------------- | ------------------------- | -------------------------------------------------------------- |
| step 1 appears (once per showing)                  | `tutorial_shown`          | `{ tutorial, replay }`                                         |
| Próximo on step n (n = 1..3), first time           | `tutorial_step_completed` | `{ tutorial, step, step_number: n, steps_total: 4, replay }`   |
| Jogar on step 4, first time                        | `tutorial_step_completed` | `{ …, step: 'speed', step_number: 4, steps_total: 4, replay }` |
| Pular or ESC on step n                             | `tutorial_skipped`        | `{ tutorial, step, step_number: n, replay }`                   |
| Voltar                                             | nothing                   |                                                                |
| Próximo on a step already completed (after Voltar) | nothing                   |                                                                |
| leaving the page with the trail open               | nothing                   |                                                                |

So a finished showing sends 1 `tutorial_shown` and 4 `tutorial_step_completed`; a showing skipped
on step 3 sends 1 `tutorial_shown`, 2 `tutorial_step_completed` and 1 `tutorial_skipped` with
`step_number: 3` (spec US5).

## Catalog (`W/lib/analytics/eventCatalog.ts`)

The three entries keep `source: 'browser'` and their descriptions and lose `offDashboard`; the
`TUTORIAL_OFF_DASHBOARD` constant goes.

## Features (`W/lib/analytics/featureCatalog.ts`)

| Feature                   | Description                                        | Sent from                                               |
| ------------------------- | -------------------------------------------------- | ------------------------------------------------------- |
| `header.help_link`        | `The account menu's link to Help`                  | `accountMenu.tsx`, on click                             |
| `help.guided_game_replay` | `The Help screen's Rever of the guided first game` | `guidedGameReplayCard.tsx`, on Rever, before the action |

They appear in the engagement dashboard's existing `feature_used` chart (broken down by
`feature`), with no query change.

## Charts (`W/lib/analytics/dashboards/retentionFunnelDashboard.ts`)

Appended after the five existing charts, Portuguese names as the dashboard's others:

```ts
const FIRST_SHOWING = { tutorial: 'first_game', replay: false };

funnelChart(
  {
    key: 'guided_game_steps',
    name: 'Primeira partida guiada: até onde vão',
    description:
      'Contas que viram a primeira partida guiada pela primeira vez e quantas passaram de cada passo, no mesmo dia.',
  },
  {
    steps: [
      { event: 'tutorial_shown', properties: FIRST_SHOWING },
      { event: 'tutorial_step_completed', properties: { ...FIRST_SHOWING, step: 'snap' } },
      { event: 'tutorial_step_completed', properties: { ...FIRST_SHOWING, step: 'play_call' } },
      { event: 'tutorial_step_completed', properties: { ...FIRST_SHOWING, step: 'fourth_down' } },
      { event: 'tutorial_step_completed', properties: { ...FIRST_SHOWING, step: 'speed' } },
    ],
    windowDays: 1,
  }
),
trendsChart(
  {
    key: 'guided_game_skips',
    name: 'Onde pulam a trilha',
    description: 'Vezes que a primeira partida guiada foi pulada, pelo passo em que estava.',
  },
  {
    series: [{ event: 'tutorial_skipped', properties: FIRST_SHOWING }],
    breakdown: 'step',
    display: 'ActionsBarValue',
  }
),
funnelChart(
  {
    key: 'guided_game_to_finish',
    name: 'Da trilha ao jogo terminado',
    description:
      'Contas que viram a primeira partida guiada pela primeira vez e terminaram um jogo no mesmo dia.',
  },
  {
    steps: [{ event: 'tutorial_shown', properties: FIRST_SHOWING }, 'game_finished'],
    windowDays: 1,
  }
),
```

The step is filtered by its id rather than `step_number` (FR-023's wording): the builders accept
string and boolean values only, and the id maps one to one to the number (`research.md` R13).
Every chart keeps `filterTestAccounts: true` from the builder. `existingDashboards.test.ts` and its
snapshot do not change.

After the merge, `/finish-issue RED-129` runs `/sync-dashboards`.
