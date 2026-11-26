# Data Model: Home Highlights

Nothing is stored in the database and no file is added to the repository outside the code. The
record is a section of a GitHub Release body; the shapes below are what the code passes around.

## In `@endzone/shared`

`packages/shared/src/types/releaseNotes.ts` (additions)

```ts
interface HomeHighlight {
  headline: string; // Portuguese, 1 to 40 characters, one line
  sentence: string; // Portuguese, 1 to 140 characters, one line
}

interface ReleaseBodyInput {
  // ...the fields of RED-121, unchanged
  homeHighlights?: HomeHighlight[]; // absent or empty: no section is written
}
```

`packages/shared/src/constants/homeHighlights.ts`

```ts
export const HOME_HIGHLIGHTS_HEADING = 'Home highlights';
export const HOME_HIGHLIGHT_SEPARATOR = ' — '; // space, em dash, space
export const HOME_HIGHLIGHT_HEADLINE_MAX = 40;
export const HOME_HIGHLIGHT_SENTENCE_MAX = 140;
```

Functions (`packages/shared/src/utils/`):

- `formatReleaseBody(input)`: unchanged signature; with `homeHighlights` non-empty it appends the
  section of `contracts/homeHighlights.md` after `## For players`.
- `parseHomeHighlights(body): HomeHighlight[]`: the bullets of `## Home highlights`, `[]` when the
  section is missing, a bullet is skipped when it has no `" — "` or an empty part.
- `parseDeployedAt(body): string | undefined`: the value of the first `- Deployed: <ISO>` line
  under `## Deploy` (a real UTC date, `...Z`), `undefined` otherwise. A new file; `parseReleaseBody`
  keeps its own copy of that rule and is not touched, and a round-trip test ties the two to the
  writer. The card's date needs it even when `## For players` is unreadable.

## In `@endzone/tools` (`packages/tools/src/release/types.ts`, additions)

```ts
type SpecHighlightResult =
  | { kind: 'none' }
  | { kind: 'highlight'; highlight: HomeHighlight }
  | { kind: 'invalid'; reason: string };

interface SkippedHighlight {
  path: string; // "specs/130-x/spec.md"
  reason: string; // the text printed and the owner reads
}

interface SpecHighlights {
  highlights: HomeHighlight[]; // commit order, one per path
  skipped: SkippedHighlight[]; // the paths whose line was refused
}
```

Functions:

- `readHeaderLines(text): string[]`: the lines after the spec's first line and before the first
  line starting `## `, with HTML comments (also multi-line) removed.
- `parseHomeHighlight(text): SpecHighlightResult`.
- `readSpecHighlights(deps, changes): Promise<SpecHighlights>`.
- `publishRecord(deps, record, items, address, homeHighlights = [])`: the extra argument goes to
  `formatReleaseBody`.

`ReleaseDeps` does not change (the fake's `log` now records lines; the interface already had `log`).

### The line's decision table (`parseHomeHighlight`)

Rest = the text after `**Home highlight**:`, trimmed, with one space added on each side; headline
and sentence = what is before and after the first `" — "`, trimmed.

| Header (before the first `## `, comments removed) | Result                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------- |
| no `**Home highlight**` line                      | `none`                                                           |
| the line is inside an HTML comment                | `none`                                                           |
| the line is after the first `## ` heading         | `none`                                                           |
| `**Home highlight**: A — B`, both parts in limits | `highlight { headline: 'A', sentence: 'B' }`                     |
| nothing after the colon                           | `invalid`: `the line is empty`                                   |
| no `" — "` in the text                            | `invalid`: `no " — " between the headline and the sentence`      |
| empty headline (`— B`)                            | `invalid`: `the headline is empty`                               |
| empty sentence (`A —`)                            | `invalid`: `the sentence is empty`                               |
| headline over 40 characters                       | `invalid`: `the headline has N characters, the limit is 40`      |
| sentence over 140 characters                      | `invalid`: `the sentence has N characters, the limit is 140`     |
| two `**Home highlight**` lines                    | the first line decides; the second is ignored                    |
| `**Player notes**: none` and a valid line         | `highlight` (independent)                                        |
| a sentence that contains `" — "`                  | `highlight`, the sentence is everything after the first `" — "`  |
| `<script>x</script>` or `**x**` in a part         | `highlight` with the text as typed (the site renders it as text) |

## On the site (`packages/website/game/server/data/releases/types.ts`, additions)

```ts
interface ReleaseHighlights {
  version: string; // "1.5.0", no "v"; the card shows it as "v1.5.0"
  deployedAt: string | undefined; // ISO 8601 UTC from the body's `Deployed` line; undefined when unreadable
  highlights: HomeHighlight[]; // may be empty
}

interface HomeHighlightCard {
  headline: string;
  sentence: string;
  version: string; // the release the highlight came from
  deployedAt: string | undefined;
}

interface GithubReleasesRead {
  releases: ReleaseSummary[]; // as before
  highlights: ReleaseHighlights[]; // one per non-draft v<int>.<int>.<int> release, input order
  failed: boolean;
}

interface CachedReleases {
  releases: ReleaseSummary[];
  highlights: ReleaseHighlights[]; // sorted newest version first
  until: number; // now + 5 min after a good read, now + 60 s after a failed one
}
```

| Situation                                               | `getLatestReleases()` | `getLatestHighlights()`                             |
| ------------------------------------------------------- | --------------------- | --------------------------------------------------- |
| a good read                                             | as before             | one entry per usable release, newest first          |
| a release body with no `## Home highlights` section     | as before             | an entry with `highlights: []`                      |
| a release with unreadable `## For players` and a bullet | skipped (as before)   | an entry with its highlights                        |
| a draft, a tag that is not `v<int>.<int>.<int>`         | skipped               | skipped                                             |
| no token, a non-200, a timeout, bad JSON                | `[]`                  | `[]` (logged as `[releases] ...`, none if no token) |
| inside the cache time                                   | the last answer       | the last answer, from the same fetch                |

`readHomeHighlights(): Promise<HomeHighlightCard[]>` (in `components/highlightsSection/`) is the
home's only input: `[]` means no area and no header item.

`formatHighlightDate(iso: string): string` (in `components/highlightsSection/`) turns
`2026-11-25T14:03:00Z` into `25 nov 2026`: `Intl.DateTimeFormat('pt-BR', { day: 'numeric', month:
'short', year: 'numeric', timeZone: 'UTC' })` by parts, joined as day, month without its trailing
dot, year (the plain `pt-BR` format reads `25 de nov. de 2026`, which is not the artboard's). The
time zone is UTC, so the server's zone never moves the day. No leading zero on the day.

`selectHomeHighlights(releases: ReleaseHighlights[]): HomeHighlightCard[]`:

1. keep the first 5 releases (they arrive newest first);
2. flatten their highlights, release by release, each release in bullet order, each carrying the
   `version` and `deployedAt` of its release;
3. drop a highlight whose trimmed headline was already taken;
4. keep the first 3.

### What the home shows, by number of highlights

| Result of `selectHomeHighlights` | Area                                        | Header item |
| -------------------------------- | ------------------------------------------- | ----------- |
| 0                                | none: no heading, no band                   | none        |
| 1                                | one card in a column of at most 380px       | "NOVIDADES" |
| 2                                | two cards in columns of at most 380px       | "NOVIDADES" |
| 3                                | three equal columns (one column on a phone) | "NOVIDADES" |

## Validation rules

- A headline is 1 to 40 and a sentence 1 to 140 characters after trimming, counted as characters a
  reader sees (`Array.from(text).length`). The limits are enforced by the release step only; the
  reader accepts any non-empty pair, so a hand-edited Release is shown as written (FR-009).
- Both parts are one line; a line break cannot occur in a header line.
- A bullet of the section is `- <headline> — <sentence>`; a headline never contains `" — "` (the
  parser split at the first one), so the pair always round-trips.
- Text is rendered as text. Nothing from a release is passed to `dangerouslySetInnerHTML`, a link
  or a style. The version is shown only if it matched `v<int>.<int>.<int>` (the fetch already drops
  other tags), and the date only if `deployedAt` is a real date.
- Commit and address of a release are never read by the site's highlights path.

## What is not stored

The release step keeps no state; GitHub is the state. The site keeps the last read in module memory
for at most 5 minutes. No cookie, no table, no new environment variable
(`GITHUB_RELEASES_TOKEN` and `GITHUB_RELEASES_REPO` are RED-121's).
