# Data Model: Central With Less Scrolling, Blocks on the Right Tabs

Nothing is stored. No table, column, migration or Server Action changes, and `getHub` keeps returning
the same `HubSnapshot` (`packages/shared/src/types/hub.ts`, unchanged). The shapes below are what the
client code passes around.

## The decision row (new, derived, never stored)

`packages/website/game/lib/career/decisionRows/types.ts`

```ts
import type { PressView } from '@endzone/shared/types/press';

import type { FeatureName } from '@/lib/analytics/featureCatalog';

export type DecisionTone = 'bad' | 'mid';

interface DecisionRowBase {
  id: 'press' | 'draft' | 'rosterCut' | 'trades' | 'renewals' | 'job';
  title: string;
  detail: string;
  tone: DecisionTone;
}

export interface PressDecisionRow extends DecisionRowBase {
  id: 'press';
  press: PressView;
}

export interface LinkDecisionRow extends DecisionRowBase {
  id: 'draft' | 'rosterCut' | 'trades' | 'renewals' | 'job';
  cta: string;
  to: string;
  feature: FeatureName;
}

export type DecisionRow = PressDecisionRow | LinkDecisionRow;
```

### Input

```ts
type DecisionSource = Pick<HubSnapshot, 'press' | 'draft' | 'tradeProposals' | 'renewals' | 'job'>;
buildDecisionRows(source: DecisionSource): DecisionRow[]
```

### Rules (one row per pending state, FR-005, FR-006, FR-011)

The rows come in this order; a row exists only when its condition holds.

| Order | `id`        | Exists when                                    | Tone                                 | `to`                      | `feature`                                                        |
| ----- | ----------- | ---------------------------------------------- | ------------------------------------ | ------------------------- | ---------------------------------------------------------------- |
| 1     | `press`     | `press !== null && press.status === 'pending'` | `bad`                                | none (a button, R5)       | none (`press_conference` is sent on the answer, by `PressBlock`) |
| 2     | `draft`     | `draft !== null && draft.state !== 'complete'` | `bad` on the clock, `mid` otherwise  | `gamePaths.draft`         | `central.draft`                                                  |
| 3     | `rosterCut` | `draft !== null && draft.rosterOver !== null`  | `mid`                                | `gamePaths.roster`        | `central.roster_cut`                                             |
| 4     | `trades`    | `tradeProposals !== null && count > 0`         | `mid`                                | `marketAddress('trades')` | `central.trade_proposals`                                        |
| 5     | `renewals`  | `renewals !== null && leaving > 0`             | `mid`                                | `gamePaths.renewals`      | `central.renewals`                                               |
| 6     | `job`       | `job.status` is `pressure` or `hot_seat`       | `bad` at `hot_seat`, `mid` otherwise | `gamePaths.job`           | `central.job`                                                    |

The texts (`title`, `detail`, `cta`) are in `contracts/decisionsStrip.md`.

`draft.rosterOver` is set only when the draft is complete and the team has not been trimmed
(`loadDraftBlock.ts`), so rows 2 and 3 never exist together: a draft that is not complete has no
`rosterOver`. Two rows of the same snapshot are never merged.

### State that is not a row

`DecisionsStrip` keeps one piece of local state: the id of the press question answered in this visit
(`answeredPressId: string | null`). It is not persisted and is gone on the next snapshot, which
carries the question as answered and so builds no press row. While it is set, the press row reads
as answered and does not count toward "N waiting".

## Props that change

All paths under `packages/website/game/`.

- `components/hq/teamCard/types.ts`: `TeamCardProps` adds `roster: Pick<HubRoster, 'averageOverall' | 'count'>`.
- `components/hq/pressBlock/types.ts`: `PressBlockProps` adds `onAnswered?: (questionId: string) => void`.
- `components/hq/hqLink/types.ts`: `HqLinkProps` adds `className?: string`.
- `components/hq/teamCalendar/types.ts`: unchanged (`upcoming`, `results`, `teamId`).
- `screens/scheduleScreen/types.ts`: `ScheduleScreenProps` adds
  `calendar: { upcoming: HubGame[]; results: HubGame[] } | null`.
- `components/schedule/scheduleView/types.ts`: `ScheduleViewProps` adds
  `calendar?: { upcoming: HubGame[]; results: HubGame[] } | null`.
- `screens/jobScreen/types.ts`: `JobScreenProps` adds `press: PressView | null`.
- `screens/jobScreen/components/latestPress/types.ts`: new, `{ press: PressView }`; the screen renders
  the block only when `press.answered !== null`.
- `components/roster/rosterHighlights/types.ts`: new, `{ roster: HubRoster }`.
- `screens/marketScreen/types.ts` and `screens/marketScreen/components/freeAgentsTab/types.ts`: the
  props add `poolCount: number | null`.
- `components/hq/hqPage/components/hqContent/types.ts`: unchanged (`snapshot`, `bracket`, `cardActions`).

`app/play/schedule/page.tsx`, `app/play/job/page.tsx` and `app/play/market/page.tsx` already hold
`hub` (the `getHub` result, `HubSnapshot | null`); they pass `hub?.upcoming`/`hub?.results`,
`hub?.press` and `hub?.market.freeAgentCount` (null-safe). `app/play/roster/page.tsx` needs no
change: `payroll={hub?.roster ?? null}` is the whole `HubRoster`.

## Analytics catalog (`packages/website/lib/analytics/`)

| File                                | Change                                                                                                                                                                                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `featureCatalog.ts`                 | add `'central.roster_cut'`; remove `'central.news'`, `'central.market'`, `'central.roster_pulse'`, `'central.team_calendar'`; reword the descriptions of `'central.draft'`, `'central.renewals'`, `'central.trade_proposals'`, `'central.job'` |
| `eventCatalog.ts`                   | remove `news_item_opened`; reword `news_viewed`, `job_status_viewed` and `press_question_viewed` descriptions                                                                                                                                  |
| `eventProperties.ts`                | remove `news_item_opened` and `NewsType`/`NewsImportance` imports if unused afterwards; `JobViewSource = 'job_page'`; `NewsViewSource` keeps `'central'`                                                                                       |
| `dashboards/engagementDashboard.ts` | remove chart `news_central_follow`; add chart `central_clicks_by_destination`                                                                                                                                                                  |

## Validation

None of the feature's data is user input. The press answer is validated by the existing
`answerPressInput` schema (`questionId` a non-empty string, `tone` one of `confident`, `humble`,
`demanding`, `evasive`), unchanged.
