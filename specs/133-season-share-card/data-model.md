# Data Model: Season-End Share Card with a Tracked Link

## Tables (one generated migration)

Schema file: `packages/database/src/schema/seasonCards.ts`, exported from
`packages/database/src/schema/schema.ts`. Migration:
`yarn workspace @endzone/tools run db:generate --name season_cards` writes
`supabase/migrations/<14-digit timestamp>_season_cards.sql` and updates
`supabase/migrations/meta/_journal.json` and `<timestamp>_snapshot.json`. New tables only: the
release before it never reads them, so it keeps working (`docs/DATABASE_MIGRATIONS.md`, rule 2).
No statement from rule 3. Both tables `.enableRLS()` with no policy.

### `season_cards`

One live card of one career season. Hard-deleted by its owner or with the career.

| Column             | Type          | Null | Default | Notes                                                                                                          |
| ------------------ | ------------- | ---- | ------- | -------------------------------------------------------------------------------------------------------------- |
| `id`               | `text`        | no   |         | Primary key. 22 base64url characters, 128 random bits (`newSeasonCardId`)                                      |
| `user_id`          | `uuid`        | no   |         | → `users.id`. The owner; never sent to a browser                                                               |
| `career_id`        | `text`        | no   |         | → `careers.id`                                                                                                 |
| `season_id`        | `text`        | no   |         | → `seasons.id`. The career's season the card is about                                                          |
| `username`         | `text`        | no   |         | `users.username` at creation                                                                                   |
| `year`             | `integer`     | no   |         | `seasons.year`                                                                                                 |
| `wins`             | `integer`     | no   |         | `team_stats.wins` (regular season)                                                                             |
| `losses`           | `integer`     | no   |         | `team_stats.losses`                                                                                            |
| `ties`             | `integer`     | no   |         | `team_stats.ties`                                                                                              |
| `points_for`       | `integer`     | no   |         | `team_stats.points_for`                                                                                        |
| `points_against`   | `integer`     | no   |         | `team_stats.points_against`                                                                                    |
| `finish`           | `text`        | no   |         | Check `season_cards_finish_check`: `champion`, `super_bowl`, `conference`, `divisional`, `wild_card`, `missed` |
| `city`             | `text`        | no   |         | `CITY_ONLY_TEAMS[teamId].city` at creation (FR-009)                                                            |
| `ranking_position` | `integer`     | yes  |         | Career-board position at creation; null when the coach is on no board                                          |
| `created_at`       | `timestamptz` | no   | `now()` |                                                                                                                |

Indexes: `season_cards_career_season_unique` unique on `(career_id, season_id)` (FR-005);
`season_cards_user_id_idx` on `user_id`; `season_cards_season_id_idx` on `season_id` (foreign-key
indexes, as `20261126205650_career_delete_foreign_key_indexes.sql` added for the other career
tables). Foreign keys `on delete no action`, like every career table; `deleteCareers` deletes the
rows first.

Not stored, on purpose (FR-008): email, team id, team name or nickname, abbreviation, logo,
colours, players, conference.

### `season_card_creations`

One row per card created by an account, for the 10-per-24-hours limit. No card content, no card
id; survives a card's deletion and `deleteCareers`.

| Column       | Type          | Null | Default             | Notes        |
| ------------ | ------------- | ---- | ------------------- | ------------ |
| `id`         | `uuid`        | no   | `gen_random_uuid()` | Primary key  |
| `user_id`    | `uuid`        | no   |                     | → `users.id` |
| `created_at` | `timestamptz` | no   | `now()`             |              |

Index `season_card_creations_user_created_idx` on `(user_id, created_at)`. A creation deletes that
account's rows older than 24 hours, so an account holds at most 10 rows.

## Shared types (`packages/shared/src/types/seasonCard.ts`)

```ts
export type SeasonCardFinish = PlayoffFinish | 'missed'; // from ./season
export type SeasonCardFormat = 'square' | 'story';

export interface SeasonCardFacts {
  username: string;
  year: number;
  wins: number;
  losses: number;
  ties: number;
  pointsFor: number;
  pointsAgainst: number;
  finish: SeasonCardFinish;
  city: string;
  rankingPosition: number | null;
}

/** One string as the card or the page shows it; `uppercase` when the image draws it in capitals. */
export interface SeasonCardLine {
  text: string;
  uppercase: boolean;
}

export interface SeasonCardText {
  wordmark: [SeasonCardLine, SeasonCardLine]; // REDZONE, BOSS
  season: SeasonCardLine; // "Temporada 2027"
  city: SeasonCardLine; // "Orange County"
  coach: SeasonCardLine; // "Técnico mestre_do_blitz"
  result: SeasonCardLine; // "Campeão"
  recordLabel: SeasonCardLine; // "Campanha"
  record: SeasonCardLine; // "12-4-1"
  pointsLabel: SeasonCardLine; // "Pontos"
  pointsFor: SeasonCardLine; // "410"
  pointsForLabel: SeasonCardLine; // "a favor"
  pointsAgainst: SeasonCardLine; // "320"
  pointsAgainstLabel: SeasonCardLine; // "contra"
  ranking: SeasonCardLine | null; // "12º no ranking de técnicos"
  footer: SeasonCardLine; // the fixed disclaimer
  site: SeasonCardLine; // "redzoneboss.com"
  headline: string; // page h1: "mestre_do_blitz fechou a temporada 2027: Campeão, 12-4-1"
  metaTitle: string; // "mestre_do_blitz · Temporada 2027 · Redzone Boss"
  metaDescription: string; // "Campeão, campanha 12-4-1. Um card de Redzone Boss."
}
```

`CITY_ONLY_TEAMS` (`packages/shared/src/constants/cityOnlyTeams.ts`):
`Record<string, { city: string; abbreviation: string }>`, 32 entries keyed by team id.

## League types (`packages/league/src/services/seasonCard/types.ts`)

```ts
export interface SeasonCardRow extends SeasonCardFacts {
  id: string;
  userId: string;
  careerId: string;
  seasonId: string;
  createdAt: string;
}

export interface CreateSeasonCardInput {
  userId: string;
  username: string;
  careerId: string;
  seasonId: string;
  teamId: string;
}

export interface CreatedSeasonCard {
  card: SeasonCardRow;
  /** False when the career season already had a card, which is answered as it is. */
  created: boolean;
}

export const SEASON_CARD_DAILY_LIMIT = 10;
```

## Website types (`packages/website/game/server/data/seasonCard/types.ts`)

```ts
/** What the Central needs for the coach's own card. */
export interface OwnSeasonCard {
  id: string;
  year: number;
}

/** What the public page and the image need; `ownerId` stays on the server. */
export interface PublicSeasonCard {
  id: string;
  ownerId: string;
  facts: SeasonCardFacts;
}
```

The page derives `isOwner` on the server and passes only booleans and strings to components.

## States

Card, for one career season:

```text
none ──Create card (limit ok, season completed)──▶ live ──Delete card / deleteCareers──▶ none
 │                                                  ▲
 └──Create card again while live───────────────────┘ (answers the same card, created: false)
```

- A deleted card's id is never reused; creating again makes a new id (FR-022, US3 scenario 5).
- Creating over the limit leaves the state at none, stores and sends nothing (FR-006).
- A card whose career season is no longer the current one (the next season started) stays live and
  reachable by its link; its owner deletes it from the page (FR-018).

Central section (client):

```text
before ──click──▶ creating ──ok──▶ created ──Copy link──▶ copied (2 s) ──▶ created
   ▲                 │                │   └─clipboard refused──▶ fallback field shown
   │                 └─refused──▶ before + message ("Too many cards today. Try again tomorrow.")
   └──deleted◀── deleting ◀──confirm── confirming ◀──Delete card── created
                              (cancel ▶ created)
```

Image endpoint: `200 image/png` for a live card and a known format; `404` empty for a malformed
id, an unknown id, a deleted id or an unknown format.

Page: proxy `404` (site not-found page) for a malformed, unknown or deleted id; otherwise `200`
with the visitor or the owner view.
