# Contract: the `ref` and the link (two pure functions)

Both live in `packages/website/admin/lib/prospects/`. No I/O, no clock, no randomness.

## `prospectRefFromHandle`

File: `prospectRef.ts`.

```ts
export function prospectRefFromHandle(
  handle: string,
  channel: ProspectChannel,
  taken: ReadonlySet<string>
): string;
```

Result always matches `^[a-z0-9-]{2,40}$` and is not in `taken`, for any handle that matches
`^[a-z0-9_-]{1,60}$`.

| Input (handle, channel, taken)                          | Result                                  |
| ------------------------------------------------------- | --------------------------------------- |
| `reddit-r-football-gm`, `reddit`, none                  | `reddit-r-football-gm`                  |
| `reddit-r_football_gm`, `reddit`, none                  | `reddit-r-football-gm`                  |
| 39 letters, `_`, `b` (41 characters), `forum`, none     | the 39 letters (cut to 40, `-` dropped) |
| `a`, `reddit`, none                                     | `reddit-a`                              |
| `_`, `reddit`, none                                     | `reddit`                                |
| `reddit-gm`, `reddit`, `{reddit-gm}`                    | `reddit-gm-2`                           |
| `reddit-gm`, `reddit`, `{reddit-gm, reddit-gm-2}`       | `reddit-gm-3`                           |
| 40 letters, `forum`, `{<those 40>}`                     | 38 letters + `-2` (40 characters)       |
| `instagram`, `other`, `{instagram}` (a reserved source) | `instagram-2`                           |

## `buildProspectLink`

File: `prospectLink.ts`.

```ts
export const PROSPECT_CAMPAIGN = 'prospeccao';

export function buildProspectLink(
  ref: string,
  channel: ProspectChannel,
  baseUrl?: string // default SITE_CONFIG.url, no trailing slash
): string;
```

Result: `<baseUrl>/?ref=<ref>&utm_source=<ref>&utm_medium=<channel>&utm_campaign=prospeccao`.

Round trip (a test, FR-003): with `search = new URL(link).search`,

```ts
const campaign = readCampaign(search); // lib/campaign/readCampaign.ts
signupOrigin(campaign!); // lib/campaign/signupOrigin.ts
// => { source: ref, utmMedium: channel, utmCampaign: 'prospeccao', utmContent: null }
```

The link opens the site's home, where `CampaignCapture` keeps the campaign for the sign-up form. It
never points at `/play` or `/ranking`, which do not capture it.

## Where each is called

| Function                | Called by                                                  |
| ----------------------- | ---------------------------------------------------------- |
| `prospectRefFromHandle` | `assignProspectRef` (server)                               |
| `buildProspectLink`     | `ProspectLinkBlock` (queue card), `ProspectRow` (pipeline) |
