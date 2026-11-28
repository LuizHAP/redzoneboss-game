# Contract: The Agenda's Server Read

## `getHub` (changed)

`packages/website/game/server/data/hub/getHub.ts`, `server-only`.

```ts
export async function getHub(player: TeamPlayer, recapWeek?: number): Promise<HubRead | null>;
```

- Calls `loadHubSnapshot` as today. When it returns `null`, returns `null`, with no agenda read.
- Otherwise returns `{ ...snapshot, agenda: await readAgenda(getDatabase(), player.userId, snapshot) }`.
- The same player and database state give an equal result on every call (the existing "does not
  move with another player's career" test keeps passing with the agenda in it).

## `HubRead` (new)

`packages/website/game/server/data/hub/types.ts`

```ts
import type { HubSnapshot } from '@endzone/shared/types/hub';
import type { Agenda } from './agenda/types';

export type HubRead = HubSnapshot & { agenda: Agenda };
```

## `readAgenda` (new)

`packages/website/game/server/data/hub/agenda/readAgenda.ts`, `server-only`.

```ts
export async function readAgenda(
  db: Database,
  userId: string,
  snapshot: HubSnapshot
): Promise<Agenda>;
```

- `firstGamePending = weekGamePlayable(snapshot) && snapshot.results.length === 0 &&
!(await hasFinishedCareerGame(db, userId))`. The database is read only when the first two hold.
- Returns `buildAgenda({ ...snapshot, firstGamePending })`.

## `buildAgenda` (new, pure)

`packages/website/game/server/data/hub/agenda/buildAgenda.ts`

```ts
export const AGENDA_LIMIT = 5;
export function buildAgenda(
  source: AgendaSource,
  rules: readonly AgendaRule[] = AGENDA_RULES
): Agenda;
```

- Walks the rules (`AGENDA_RULES` from `agendaRules.ts` by default; tests pass their own list to
  prove a new rule plugs in) in order, keeps the non-null items,
  `pendingCount = kept.length`, `items = kept.slice(0, AGENDA_LIMIT)`.
- No clock, no randomness, no sort.
- The order and the rules are in `data-model.md` ("Item rules, in order").

## `AGENDA_RULES` (new)

`packages/website/game/server/data/hub/agenda/agendaRules.ts`

```ts
export type AgendaRule = (source: AgendaSource) => AgendaItem | null;
export const AGENDA_RULES: readonly AgendaRule[] = [
  weekGameItem, // first_game or game
  pressItem,
  tradesItem,
  renewalsItem,
  draftItem,
  rosterCutItem,
  jobItem,
];
```

Adding a type means adding one rule here and its value to `AgendaItemType`. Nothing else changes.

Rule files: `weekGameItem.ts` (R4), `decisionItems.ts` (`pressItem`, `tradesItem`, `renewalsItem`,
`jobItem`), `draftItems.ts` (`draftItem`, `rosterCutItem`).

## `weekGamePlayable` (new, pure)

`packages/website/game/server/data/hub/agenda/weekGamePlayable.ts`

```ts
export function weekGamePlayable(source: Pick<HubSnapshot, 'weekCard' | 'draft'>): boolean;
```

True when `weekCard?.state` is `gameDay` or `inProgress`, `weekCard.game !== null`, and
`draft === null || draft.state === 'complete'`. Used by `weekGameItem` and `readAgenda`.

## `hasFinishedCareerGame` (new)

`packages/league/src/services/career/hasFinishedCareerGame.ts`, imported by the website as
`@endzone/league/services/career/hasFinishedCareerGame`.

```ts
export async function hasFinishedCareerGame(db: Database, userId: string): Promise<boolean>;
```

One `select exists (...)` query (research R5). Reads only. True for a completed game of a team the
account coached, in any of its careers, active or ended.

## Destinations (unchanged addresses)

| Type                 | Address                                                |
| -------------------- | ------------------------------------------------------ |
| `first_game`, `game` | `gamePaths.game(weekCard.game.id)` → `/play/game/<id>` |
| `press`              | none (opens in place)                                  |
| `trades`             | `marketAddress('trades')` → `/play/market?tab=trades`  |
| `renewals`           | `gamePaths.renewals` → `/play/renewals`                |
| `draft`              | `gamePaths.draft` → `/play/draft`                      |
| `roster_cut`         | `gamePaths.roster` → `/play/roster`                    |
| `job`                | `gamePaths.job` → `/play/job`                          |

## The dashboard page (changed)

`packages/website/app/play/dashboard/page.tsx`

```tsx
const hub = await getHub(player, readRecapWeek(recap));
const readId = crypto.randomUUID();
// ...
<CareerHub snapshot={hub} />
<DashboardScreen bracket={bracket} agenda={hub?.agenda ?? null} readId={readId} />
```

`readId` is created after the session and hub reads, so `cacheComponents` treats the render as
dynamic, as it already is.
