# Contract: events and the feature

Constitution VI. Each event is one entry in `packages/website/lib/analytics/eventProperties.ts`, one
in `eventCatalog.ts` and one call; the feature is one entry in `featureCatalog.ts`. Nothing else
calls PostHog (`noRawCapture.test.ts`). No event carries an email, a username or the group's name.

## `eventProperties.ts`

In `ServerEventProperties`:

```ts
group_created: {
  group_id: string;
  groups_of_account: number;
}
group_joined: {
  group_id: string;
  via: 'code' | 'link';
  member_count: number;
}
```

In `BrowserEventProperties`:

```ts
group_invite_opened: {
  signed_in: boolean;
}
```

## `eventCatalog.ts`

```ts
group_created: {
  source: 'server',
  description:
    'A coach created a friends group, with its id and how many groups the account is in after it',
},
group_joined: {
  source: 'server',
  description:
    "A coach joined a friends group, by typing its code or by an invite link, with the group's id and its member count after joining",
},
group_invite_opened: {
  source: 'browser',
  description:
    "A group's invite link was opened by a visitor or a signed-in player; the group's id is the link's utm_campaign",
},
```

None has `offDashboard`: all three are charted (`contracts/dashboard.md`).

## `featureCatalog.ts`

```ts
groups: 'The groups page opening',
```

## Where each is sent

| Event                 | Sender                                                                                                                                  | When                                                                              |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `group_created`       | `captureServerEvent(player, ...)` in `G/server/actions/groups/createGroup.ts`                                                           | after a group is stored; `groups_of_account` is the count after creating          |
| `group_joined`        | `captureServerEvent(player, ...)` in `G/server/actions/groups/joinGroup.ts`                                                             | after a membership is stored; never for `alreadyMember` or a refusal              |
| `group_invite_opened` | `trackEvent('group_invite_opened', { signed_in })` in `W/components/groupInvitePage/components/inviteOpenedEvent/inviteOpenedEvent.tsx` | once per page view of `/group/<code>`; only the browser knows a visitor opened it |
| `feature_used`        | `trackEvent('feature_used', { feature: 'groups' })` in `G/components/groups/groupsViewTracker/groupsViewTracker.tsx`                    | once per visit to the list page (`/play/groups`)                                  |

`captureServerEvent` adds the account id and `is_admin`, `invited`, `team_id`
(`G/server/analytics/captureServerEvent.ts`). With `NEXT_PUBLIC_POSTHOG_KEY` unset (local, tests)
nothing is sent. Server tests read what was sent with `serverEventsForTest('<event>')`
(`@game/server/testing/testAnalytics`); browser tests mock `@/lib/analytics/trackEvent`.

## The UTM

`group_invite_opened` has no UTM property. The link's `utm_source=group`, `utm_medium=invite` and
`utm_campaign=<groupId>` reach PostHog as the page view's and the person's first-visit properties
(`posthog-js` records them), and reach the database through `AccountOriginCapture` only when
`ACCOUNT_ORIGIN_ENABLED` is on (`research.md` R11). The funnel joins the opener to the join through
PostHog's identity merge, as the season card's link does for `card_link_opened`.
