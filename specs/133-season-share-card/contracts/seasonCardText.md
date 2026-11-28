# Contract: The card's text, the image tree and the city table

## `seasonCardText(facts: SeasonCardFacts): SeasonCardText`

File: `packages/shared/src/utils/seasonCardText.ts`. Pure, Portuguese, no import from the site,
the league or the tools. Every string the card draws and the page shows comes from here.

| Field                | Text                                                                          | `uppercase` |
| -------------------- | ----------------------------------------------------------------------------- | ----------- |
| `wordmark`           | "REDZONE", "BOSS"                                                             | yes         |
| `season`             | "Temporada <year>"                                                            | yes         |
| `city`               | `facts.city`                                                                  | yes         |
| `coach`              | "Técnico <username>"                                                          | no          |
| `result`             | by finish, below                                                              | yes         |
| `recordLabel`        | "Campanha"                                                                    | yes         |
| `record`             | "<wins>-<losses>-<ties>" (the tie always shown, as `recordLabel` in the game) | no          |
| `pointsLabel`        | "Pontos"                                                                      | yes         |
| `pointsFor`          | "<pointsFor>"                                                                 | no          |
| `pointsForLabel`     | "a favor"                                                                     | no          |
| `pointsAgainst`      | "<pointsAgainst>"                                                             | no          |
| `pointsAgainstLabel` | "contra"                                                                      | no          |
| `ranking`            | "<position>º no ranking de técnicos", or `null` without a position            | no          |
| `footer`             | "Redzone Boss, jogo independente, sem vínculo com a NFL ou seus times"        | no          |
| `site`               | "redzoneboss.com"                                                             | no          |
| `headline`           | "<username> fechou a temporada <year>: <result>, <record>"                    | n/a         |
| `metaTitle`          | "<username> · Temporada <year> · Redzone Boss"                                | n/a         |
| `metaDescription`    | "<result>, campanha <record>. Um card de Redzone Boss."                       | n/a         |

Results (FR-010):

| `finish`     | `result`                                    |
| ------------ | ------------------------------------------- |
| `champion`   | "Campeão"                                   |
| `super_bowl` | "Vice-campeão"                              |
| `conference` | "Eliminado na final da conferência"         |
| `divisional` | "Eliminado nas semifinais da conferência"   |
| `wild_card`  | "Eliminado na primeira rodada dos playoffs" |
| `missed`     | "Fora dos playoffs"                         |

`SEASON_CARD_FOOTER` and `SEASON_CARD_SITE` are exported constants, so the footer test compares
against the spec's words, not against itself: the test writes the expected sentence literally.

## `seasonCardImage(text: SeasonCardText, finish: SeasonCardFinish, format: SeasonCardFormat): ReactElement`

File: `packages/website/lib/seasonCard/seasonCardImage/seasonCardImage.tsx`. Returns a tree of host
elements (`div`, `span`) only, every style inline:

- width 1080, height 1080 (square) or 1920 (story); padding 56 or 80; vertical gap 24 or 44;
- every element with `fontSize` has `fontSize >= 36` (FR-013);
- no `display: 'grid'`; every element with more than one child has `display: 'flex'`;
- `fontFamily` only `'Oswald'` or `'Barlow'`;
- text children are exactly the `SeasonCardText` strings, with `textTransform: 'uppercase'` where
  the line says `uppercase: true`, and none where it says false;
- no `img`, no `src`, no colour outside the site palette (research R3).

`renderSeasonCardImage(card: PublicSeasonCard, format: SeasonCardFormat): Promise<ImageResponse>`
in `lib/seasonCard/renderSeasonCardImage.tsx` wraps it with the fonts and the headers of
contracts/routes.md.

## Formats (`lib/seasonCard/seasonCardFormats.ts`)

```ts
export const SEASON_CARD_SIZES: Record<SeasonCardFormat, { width: 1080; height: 1080 | 1920 }>;
export function readSeasonCardFormat(value: string): SeasonCardFormat | null; // 'square' | 'story' | null
```

## Links (`lib/seasonCard/seasonCardLinks.ts`)

```ts
export function seasonCardPath(id: string): string; // "/card/<id>"
export function seasonCardImagePath(id: string, format: SeasonCardFormat): string; // "/card/<id>/image/<format>"
export function seasonCardShareQuery(year: number): string; // "utm_source=card&utm_medium=share&utm_campaign=season-<year>"
export function seasonCardShareUrl(origin: string, id: string, year: number): string;
export function seasonCardPlayHref(gameOpen: boolean, year: number): string; // "/play?<query>" or "/?<query>"
export function seasonCardFileName(year: number, format: SeasonCardFormat): string;
// "redzone-boss-temporada-<year>-quadrado.png" | "redzone-boss-temporada-<year>-stories.png"
```

## `CITY_ONLY_TEAMS`

File: `packages/shared/src/constants/cityOnlyTeams.ts`. Moved from
`packages/tools/src/db/demoLeague/demoTeams.ts`, values unchanged. Highlights: `team-nyg` New York
(NYC), `team-nyj` New Jersey (NJE), `team-lar` Los Angeles (LAX), `team-lac` Orange County (ORA).
`demoTeams.ts` reads `city` and `abbreviation` from it and keeps `stadiumId`, `stadiumName` and
`stadiumCity`.

## `isSeasonCardId(value: string): boolean`

File: `packages/shared/src/utils/seasonCardId.ts`. `/^[A-Za-z0-9_-]{22}$/`.

## The forbidden list (FR-024)

Built in `packages/tools/src/db/demoLeague/seasonCardMarks.test.ts` from
`readRealMarks().teams` (32 `name`, 32 `abbreviation`) plus "NFL", "AFC", "NFC", "Super Bowl".
Matching rule pending the owner (plan Q1); proposed: abbreviations case-sensitive on the text as
drawn, the rest case-insensitive, whole words, every field but `footer`.
