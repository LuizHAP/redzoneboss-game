# Contract: Injury News

An injury story is a row of the existing `league_news` with the new type `injury`.

## Type and labels

- `NEWS_TYPES` (`packages/shared/src/types/news.ts`): `['result', 'performance', 'record', 'playoffs', 'market', 'injury']`.
- `NEWS_TYPE_LABELS.injury = 'Injury'`, `NEWS_FILTER_LABELS.injury = 'Injuries'`
  (`packages/website/game/lib/news/newsTypeLabels.ts`). The filter chip is the last one.
- `readNewsQuery` follows `NEWS_TYPES`, so `?type=injury` is read with no change.

## The rule (`packages/league/src/domains/news/rules/injury/injury.ts`)

```ts
injuryNews(input: WeekNewsInput): NewsDraft[]
```

For each `WeekInjury` of `input.injuries` (the week's injuries of the career):

- Written when `starter` is true **and** (`weeksOut === null` or `weeksOut >= 4`, or `position === 'QB'`,
  or `teamId === input.yourTeamId`).
- Also written for a non-starter only when he is a QB or season-ending (never for a backup of one or
  two weeks, US4 scenario 3).
- `importance`: 2 for a QB or a season-ending injury, 1 otherwise.
- `type: 'injury'`, `gameId: injury.gameId`, `teamIds: [teamId]`, `playerIds: [playerId]`,
  `subject: injury.id`, `factKey: 'injury:' + injury.id`.
- `title`: `{Full name} out for the season with {phrase}` or `{Full name} out {n} week(s) with {phrase}`,
  where `phrase` is `injuryPhrase(name)`: ankle "an ankle injury", hamstring "a hamstring injury",
  concussion "a concussion", shoulder "a shoulder injury", knee "a knee injury", torn ACL "a torn ACL".
- `body`: `{City} {Nickname} {POS}, {n} week(s) or the season. Expected back in week {returnWeek}.` /
  `... Out for the season.`

Title examples: `Chris Godwin Jr. out for the season with a torn ACL`,
`Patrick Mahomes out 3 weeks with an ankle injury`, `Aidan Hutchinson out 1 week with a concussion`.

## In `buildWeekNews`

- `WeekNewsInput` gains `injuries: WeekInjury[]` and `yourTeamId: string | null`; the existing
  fixtures (`weekNewsForTest.ts`) default them to `[]` and `null`.
- `injuryNews` is added to `RULES`. The result is sorted by importance, then by type with `injury`
  last among equals, then by subject, and cut at `MAX_NEWS_PER_WEEK = 12` (`newsThresholds.ts`, unchanged).
- At most `MAX_INJURY_NEWS_PER_WEEK = 4` injury stories of other teams are kept, the most important
  first (importance, then subject), before the cut at 12. Stories about the career's own team are not
  counted against it (owner decision, 2026-11-29).
- `dedupeKey`: `<seasonId>:<week>:injury:<injuryId>`; `insertNews` is `onConflictDoNothing`, so a
  second close writes none.

## Writer (`generateWeekNews.ts`)

Reads `weekInjuries(db, seasonId, week)`, the career's team (`seasons.careerId` to `careers.teamId`),
and adds the injured players' names to `players`. Runs before `closeWeekInjuries` in the same transaction.

## Page

No new component: `NewsCard`, `NewsTitle` (links `player_ids`), the type chip and the filter already
render a type from the label tables. The release running during the deploy renders an unknown type
as an empty label (RED-114's guarantee) and does not fail.
