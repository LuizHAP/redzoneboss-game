# Contract: the sign-up sources the panel reads

Read: `packages/website/admin/server/data/listSignupSources.ts`.
Shown by: `packages/website/admin/screens/signupSourcesScreen/signupSourcesScreen.tsx` (tab
`Cadastros por link`, `app/admin/partners/links/page.tsx`).

## `listSignupSources(db)`

```ts
export async function listSignupSources(db: Database): Promise<SignupSourceRow[]>;

export interface SignupSourceRow {
  source: string;
  signups: number;
  lastAt: string | null; // ISO; null when the prospect's link has no sign-up
  prospectHandle: string | null;
  prospectName: string | null;
  prospectChannel: ProspectChannel | null;
}
```

### Which rows

A row for each of:

1. every `newsletter_signups.source` that is not null and not `website`, with its count and last date;
2. every prospect with a `ref` and a status other than `do_not_contact`, with `signups: 0` and
   `lastAt: null` when its `ref` is no source.

A source and a prospect with the same `ref` are one row, carrying the prospect's `prospectHandle`,
`prospectName` and `prospectChannel`. A source that is no prospect's `ref` has the three at `null`.

Order: `signups` descending, then `source`.

| Case                                              | Row                                                                                                                               |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| source `x`, 2 sign-ups, no prospect               | `{ source: 'x', signups: 2, lastAt, prospectHandle: null, prospectName: null, prospectChannel: null }`                            |
| `reddit-r-football-gm`, 1 sign-up                 | `{ source, signups: 1, lastAt, prospectHandle: 'reddit-r-football-gm', prospectName: 'r/FootballGM', prospectChannel: 'reddit' }` |
| prospect `reddit-a-forum`, link made, no sign-up  | `{ signups: 0, lastAt: null, ... }`                                                                                               |
| prospect erased (`do_not_contact`, `ref` cleared) | no prospect row; its old sign-ups stay under their source, prospect fields `null`                                                 |
| sign-ups with source `website`                    | no row                                                                                                                            |

## What the table shows

Columns are the same four: Origem, Prospecto, Cadastros, Último.

| `prospectChannel` | `prospectHandle` | "Prospecto" cell                             |
| ----------------- | ---------------- | -------------------------------------------- |
| `x`               | set              | `@<handle>`                                  |
| another channel   | set              | `<prospectName> · <CHANNEL_LABELS[channel]>` |
| `null`            | `null`           | `—`                                          |

"Último" is `formatAdminDate(lastAt)`, which prints `—` for `null`. The empty state ("Nenhum cadastro
veio por link de parceiro ou campanha ainda.") shows only when there are no rows at all.

## Unchanged

Existing rows keep their values (FR-008). `listProspects` and its `signups` count are not changed.
