# Contract: what the site exposes

No new URL and no API route. The interface is one server function, one screen's props, one menu item
and one anchor.

## `getLatestReleases()` (server only)

`packages/website/game/server/data/releases/getLatestReleases.ts`

```ts
function getLatestReleases(now?: number): Promise<ReleaseSummary[]>;
function forgetLatestReleases(): void; // tests
```

- Returns the usable releases, newest version first (`compareVersions` on the tag), up to 30. Never
  throws; `[]` means none or unreadable (the two are the same to the page, FR-021).
- A good answer is kept for 5 minutes (`RELEASES_CACHE_MS`); a failed read or a missing token is kept
  for 60 seconds (`RELEASES_FAILURE_CACHE_MS`). A page view inside that window makes no request
  (FR-020).
- `fetchGithubReleases(fetchImpl = fetch)` is the injected part: it builds the request of
  `externalCalls.md`, maps the JSON to `ReleaseSummary` with `parseReleaseBody` and drops what it
  cannot use. Tests pass a fake `fetch`.

## The page

`app/play/about/page.tsx` (server component, same URL `/play/about`):

1. `await connection()` first (so the cache's clock is read in a dynamic render under
   `cacheComponents`);
2. `const releases = await getLatestReleases()`;
3. `<Suspense><AboutScreen releases={releases} /></Suspense>`.

It follows the game's release flag and needs a session like every `/play` page; that is the proxy's
job and does not change.

## `AboutScreen` props

`packages/website/game/screens/aboutScreen/types.ts`

```ts
interface AboutScreenProps {
  releases: ReleaseSummary[]; // newest first; [] when none or unreadable
}
```

| Input      | What the page shows                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------- |
| 0 releases | The page of today minus the section and minus the Version line; no error, no empty heading (FR-021) |
| 1 to 5     | The "What's new" section with all of them, newest first; Version line = the first one's version     |
| 6 or more  | The section with the first 5 (`WHATS_NEW_LIMIT`); nothing older                                     |

- Each release shows its version, its date (`Nov 25, 2026`, from the UTC date, `Intl.DateTimeFormat`
  with `en-US`, `dateStyle: 'medium'`, `timeZone: 'UTC'`) and its items as text.
- The Version line reads `1.5.0` (no `v`). It never reads `1.0.0` unless a release is `1.0.0`.
- The section is `id="whats-new"` (`WHATS_NEW_ANCHOR`). Layout, spacing, icons and the page's three
  states follow the artboards "About · novidades (RED-121)", its phone and light-theme variant,
  and "About · sem a seção quando a leitura falha (RED-121)"; the build reads them on the canvas
  (a date format or heading the artboard shows differently wins over the defaults above).
- `APP_VERSION` is no longer imported by the page.

## The account menu item

`accountMenu.tsx`, after Profile:

| Part    | Value                                                                                          |
| ------- | ---------------------------------------------------------------------------------------------- |
| Label   | `What's new` (per the artboard "Menu da conta · What's new (RED-121)")                         |
| Link    | `gamePaths.aboutWhatsNew` = `/play/about#whats-new`                                            |
| Event   | `trackEvent('feature_used', { feature: 'header.whats_new_link' })` on click; no new event name |
| Catalog | `featureCatalog.ts`: `'header.whats_new_link': "The account menu's link to What's new"`        |
| Shown   | always when the menu is, whatever the releases' state (the Central shows no notice, FR-022)    |

## `gamePaths.ts`

```ts
export const WHATS_NEW_ANCHOR = 'whats-new';
// in gamePaths:
aboutWhatsNew: `${ENTRY}/about#${WHATS_NEW_ANCHOR}`,
```

`gamePaths.test.ts` asserts the address; `whatsNewSection` uses the same constant for its `id`.

## Environment

| Variable                | Where                                                               | Meaning                                                                                               |
| ----------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `GITHUB_RELEASES_TOKEN` | Vercel Production (sensitive); optional in `.env.development.local` | Read-only fine-grained token; empty or missing means no section                                       |
| `GITHUB_RELEASES_REPO`  | optional anywhere                                                   | `owner/name`; default `endzone-manager/endzone-simulator`; for a scratch repo while checking the page |

Both are documented, empty, in `.env.example`.
