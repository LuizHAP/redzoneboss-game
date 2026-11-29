# Contract: Events, Feature and Charts

Constitution VI. Each event is one entry in `packages/website/lib/analytics/eventProperties.ts`
(`ServerEventProperties`) and one in `eventCatalog.ts` (source `server`, description), and is sent only
through `captureServerEvent` (`@game/server/analytics/captureServerEvent`), which adds the account id,
`is_admin`, `invited` and `team_id`. None carries an email, a name or a username. Tests read what was
sent with `serverEventsForTest('<event>')` and assert the properties with `toEqual`.

## Events

### `league_coaches_fired` (server, new)

Sender: the `advanceWeek` action (`packages/website/game/server/actions/season/advanceWeek.ts`), from
`advanced.blackMonday`, as `coach_dismissed` is sent from `advanced.dismissal`.

```ts
league_coaches_fired: {
  firings: number; // blackMonday.firings, 0 to 31
  for_owner_trust: number; // blackMonday.ownerFirings
}
```

| Situation                                                | Sent                                                   |
| -------------------------------------------------------- | ------------------------------------------------------ |
| The close of the regular season (`blackMonday !== null`) | once, when the close wrote at least one firing         |
| A close with no AI firing, any other week, or a repeat   | no                                                     |
| The analytics read fails                                 | no error for the player (try/catch as `sendDismissal`) |

### `employed_offer_made` (server, new)

Sender: the `advanceWeek` action, when `blackMonday.offer !== null`.

```ts
employed_offer_made: {
  rank_gap: number; // the career team's strength rank minus the offering team's; positive when the offer is stronger
  job_score: number; // the player's job score when the offer was made
}
```

### `employed_offer_answered` (server, new)

Senders: the `answerEmployedOffer` action for `accepted` and `declined`; the `advanceWeek` action for
`expired`, from `advanced.offerExpired`.

```ts
employed_offer_answered: {
  answer: 'accepted' | 'declined' | 'expired';
  rank_gap: number; // as above, read from the stored offer
}
```

| Situation                                               | Sent                                                                      |
| ------------------------------------------------------- | ------------------------------------------------------------------------- |
| The player takes it                                     | once, `accepted`                                                          |
| The player declines it                                  | once, `declined`                                                          |
| The season is completed with the offer waiting          | once, `expired`                                                           |
| The season is completed with the offer taken (the move) | no                                                                        |
| The admin fast forward completes the season             | `expired` for a waiting offer, as above; the fast forward never takes one |

### `news_filtered` (browser, existing)

The Coaching chip sends it with `type: 'coaching'`; `NewsType` already types the property, and the
`news_filters_by_type` chart breaks down by it. No change.

## Catalog entries

`eventCatalog.ts` descriptions:

- `league_coaches_fired`: "A regular season closed and the league's AI teams were judged by the
  Black Monday rule, with how many fired their coach and how many of them for the owner's trust"
- `employed_offer_made`: "A team that fired its coach offered the job to an employed player, with the
  roster strength gap and the player's job score"
- `employed_offer_answered`: "An employed player took, declined or let expire an offer from a team that
  fired its coach, with the roster strength gap"

All three are on a chart, so none needs `offDashboard`.

## Feature and agenda type

| Name                | Where                                                                                                        | When                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| `central.job_offer` | `FEATURES` in `featureCatalog.ts`: "The Central's job offer block or agenda row that opens the offer screen" | the agenda row's click (`feature` field) and the block's "Offer details" click |
| `job_offer`         | `AgendaItemType` in `eventProperties.ts`                                                                     | `agenda_item_opened.item` and `agenda_shown.top_item` for the new row          |

## Charts

A new file `packages/website/lib/analytics/dashboards/coachingCharts.ts` exports
`COACHING_CHARTS: ChartDefinition[]`; `engagementDashboard.ts` spreads it with one line after
`...AGENDA_CHARTS`. Labels are Portuguese, like the others. The existing charts' queries do not
change, so the snapshot of `existingDashboards.test.ts` gains only the three new charts.

| Key                                 | Name                                         | Query                                                                                                                                                                                                                                                                                                       |
| ----------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `league_coaches_fired_per_season`   | Demissões de técnicos da IA por Black Monday | trends of `league_coaches_fired` with math `median` of `firings` (label "Demissões") and of `for_owner_trust` (label "Pela confiança do dono"), `interval: 'week'`, `dateFrom: '-90d'`; one event is one career's Black Monday, so the median is the firings of a typical one (the band to watch is 3 to 8) |
| `employed_offers_by_answer`         | Ofertas a técnicos empregados por resposta   | trends of `employed_offer_answered`, breakdown `answer`, `ActionsBarValue`; with `employed_offer_made` as a first series                                                                                                                                                                                    |
| `employed_offers_taken_by_rank_gap` | Ofertas aceitas por diferença de força       | trends of `employed_offer_answered` filtered `answer = accepted`, breakdown `rank_gap`, `ActionsBarValue`; `central.job_offer` `feature_used` as a second series, "Ofertas abertas pela Central"                                                                                                            |

`coachingCharts.test.ts` checks each chart's events and breakdown. `catalogCoverage.test.ts` must
pass. After the merge, `/finish-issue` runs `/sync-dashboards`.
