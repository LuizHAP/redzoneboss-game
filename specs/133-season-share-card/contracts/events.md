# Contract: Events

Each event is one entry in `packages/website/lib/analytics/eventProperties.ts` and one in
`eventCatalog.ts`. No event carries the username, an email or a name. Server events also carry,
through `captureServerEvent`, the account id as `distinctId` and `$set` of `is_admin`, `invited`,
`team_id`.

```ts
export type SeasonCardShareMethod = 'download' | 'copy_link';
export type SeasonCardPlace = 'central' | 'card_page';

export interface BrowserEventProperties {
  // …the existing entries
  card_shared: {
    card_id: string;
    method: SeasonCardShareMethod;
    format: SeasonCardFormat | null; // null for copy_link
    place: SeasonCardPlace;
  };
  card_link_opened: { card_id: string; is_owner: boolean; signed_in: boolean };
}

export interface ServerEventProperties {
  // …the existing entries
  card_generated: { card_id: string; year: number; finish: SeasonCardFinish; ranked: boolean };
  card_deleted: { card_id: string; place: SeasonCardPlace };
}
```

| Event              | Source  | Sent from                               | When                                                     | Not sent when                                                  |
| ------------------ | ------- | --------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------- |
| `card_generated`   | server  | `createSeasonCard` action               | a new card row was inserted                              | the card existed, over the limit, season not complete, refused |
| `card_shared`      | browser | `useSeasonCardShare` (Central and page) | a download link is clicked; the clipboard write resolved | the clipboard refused                                          |
| `card_link_opened` | browser | `CardOpenedEvent` on the public page    | once per page view (ref guard against the double effect) | the page answered 404                                          |
| `card_deleted`     | server  | `deleteSeasonCard` action               | the owner's row was deleted                              | another account, malformed id, no card                         |

Catalog descriptions (English, as the catalog):

- `card_generated`: "A coach created the share card of a completed season, with its finish and whether it shows a ranking position"
- `card_shared`: "A coach downloaded their season card or copied its link, from the Central or the card's page"
- `card_link_opened`: "A season card's public page was opened, by its own coach or by anyone else with the link"
- `card_deleted`: "A coach deleted their season card, from the Central or the card's page; its link answers not-found"

Tests: server events with `serverEventsForTest('card_generated')` and
`serverEventsForTest('card_deleted')`, exact properties; browser events with a mocked
`@/lib/analytics/trackEvent`, exact arguments.
