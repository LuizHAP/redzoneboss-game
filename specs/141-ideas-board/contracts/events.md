# Contract: events and the feature

Constitution VI. Each event is one entry in `packages/website/lib/analytics/eventProperties.ts`, one in
`eventCatalog.ts` and one call; the feature is one entry in `featureCatalog.ts`. Nothing else calls
PostHog (`noRawCapture.test.ts`). No event carries an email, a username, a title or a description.

## `eventProperties.ts`

In `BrowserEventProperties`, after `ranking_viewed`:

```ts
ideas_viewed: {
  idea_count: number;
  voted_count: number;
}
```

In `ServerEventProperties`, before `card_generated`:

```ts
idea_submitted: {
  anonymous: boolean;
  ideas_this_week: number;
}
idea_voted: {
  idea_id: string;
  voted: boolean;
  status: IdeaStatus;
}
```

`IdeaStatus` is imported from `@endzone/shared/types/ideas`; its values (`voting`, `planned`,
`in_progress`, `done`) are the property's values.

## `eventCatalog.ts`

```ts
ideas_viewed: {
  source: 'browser',
  description:
    'The ideas board was opened by a signed-in player, with how many ideas were on screen and how many the player had already voted for',
},
idea_submitted: {
  source: 'server',
  description:
    "A player sent an idea for approval, with whether they chose to be anonymous and how many ideas the account has sent in the last 7 days, this one included",
},
idea_voted: {
  source: 'server',
  description:
    "A player's vote on an idea was added or taken back, with the idea's id, which of the two it was and the idea's status",
},
```

None has `offDashboard`: all three are charted (`contracts/dashboard.md`).

## `featureCatalog.ts`

After `header.profile_link`:

```ts
'header.ideas_link': "The account menu's link to the ideas board",
```

## Where each is sent

| Event            | Sender                                                                                                                  | When                                                                                                                                 |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `ideas_viewed`   | `trackEvent('ideas_viewed', { idea_count, voted_count })` in `G/components/ideas/ideasViewTracker/ideasViewTracker.tsx` | once per visit of `/play/ideas`; `idea_count` is the ideas on screen, `voted_count` the viewer's voted flags among them              |
| `idea_submitted` | `captureServerEvent(player, ...)` in `G/server/actions/ideas/submitIdea.ts`                                             | after an idea is stored; never for a refusal (limit, username, validation)                                                           |
| `idea_voted`     | `captureServerEvent(player, ...)` in `G/server/actions/ideas/setIdeaVote.ts`                                            | only when the vote row changed (`changed`); `voted` is true when added and false when taken back; never for `unchanged` or a refusal |
| `feature_used`   | `trackEvent('feature_used', { feature: 'header.ideas_link' })` in `accountMenu.tsx`                                     | on a click of the menu item                                                                                                          |

`captureServerEvent` adds the account id and `is_admin`, `invited`, `team_id`
(`G/server/analytics/captureServerEvent.ts`). With `NEXT_PUBLIC_POSTHOG_KEY` unset (local, tests)
nothing is sent. Server tests read what was sent with `serverEventsForTest('<event>')`
(`@game/server/testing/testAnalytics`); browser tests mock `@/lib/analytics/trackEvent`.

## What the tests assert

- `idea_voted`: exact properties `{ idea_id, voted: true, status: 'voting' }` after a vote, `voted:
false` after an undo, the idea's real status (`planned`), and **no event** for a repeated vote, a
  repeated undo, a vote on a pending or "Feito" idea and a refusal.
- `idea_submitted`: exact properties, `anonymous` true for the default choice and false when the name
  is shown, `ideas_this_week` 1 then 2 then 3, and **no event** for the 4th (limit), a short title or
  an account without a username asking to show it.
- `ideas_viewed`: sent once with `idea_count` and `voted_count` however often the component
  re-renders; not sent by the tracker of another page.
- A key scan: none of the three events' property types has `title`, `description`, `username`, `email`.
