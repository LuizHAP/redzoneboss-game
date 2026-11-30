# Data Model: Sign-up Source Links for Prospects Off X

**No migration, no new table, no new column.** `partner_prospects.ref` and
`newsletter_signups.source` exist. `supabase/migrations/` and `packages/database/src/schema/` are not
touched.

## Stored data this feature reads or writes

### `partner_prospects` (written: `ref` only)

| Column    | Type               | Role here                                                                                           |
| --------- | ------------------ | --------------------------------------------------------------------------------------------------- |
| `id`      | uuid               | the action's input                                                                                  |
| `handle`  | text, unique       | the input of the `ref` rule; off X it matches `^[a-z0-9_-]{1,60}$`                                  |
| `channel` | text (enum)        | `x` is refused; any other is the link's `utm_medium`                                                |
| `status`  | text (enum)        | only `approved` may be given a `ref`; `do_not_contact` rows are left out of the panel               |
| `name`    | text               | shown in `Cadastros por link` for a prospect off X                                                  |
| `ref`     | text, unique, null | the only column written; `^[a-z0-9-]{2,40}$` by `partner_prospects_ref_format`; cleared by an erase |

Written by one statement: `update partner_prospects set ref = :candidate where id = :id and ref is
null`. A `ref` is never changed once stored: the update's guard and the action both leave it alone.

### `newsletter_signups` (read only)

| Column       | Role                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| `source`     | `ref ?? utm_source ?? 'website'` (`signupOrigin`); equals a prospect's `ref` when the person came through its link |
| `created_at` | the panel's "Último" date                                                                                          |

Sign-ups of a prospect are the rows whose `source` equals its `ref`. Nothing is copied or moved.

## Derived values (computed, never stored)

### Prospect link

`<SITE_CONFIG.url>/?ref=<ref>&utm_source=<ref>&utm_medium=<channel>&utm_campaign=prospeccao`

| Part           | Value                  | Becomes, in the sign-up                        |
| -------------- | ---------------------- | ---------------------------------------------- |
| `ref`          | the prospect's `ref`   | `source` (wins over `utm_source`)              |
| `utm_source`   | the same `ref`         | not stored (`ref` won); PostHog's `utm_source` |
| `utm_medium`   | the prospect's channel | `utm_medium`                                   |
| `utm_campaign` | `prospeccao`           | `utm_campaign`                                 |

### Taken refs (the input of the `ref` rule)

The union of: every `partner_prospects.ref`, every distinct `newsletter_signups.source`, `website`,
and the values of `SHORT_LINKS` in `lib/campaign/shortLinks.ts` (`x`, `instagram`).

## Types

`W/admin/lib/prospects/types.ts`:

```ts
export interface SignupSourceRow {
  source: string;
  signups: number;
  lastAt: string | null; // null: the prospect has a link and no sign-up yet
  prospectHandle: string | null;
  prospectName: string | null;
  prospectChannel: ProspectChannel | null;
}
```

`ProspectRow` is unchanged: it already carries `ref`, `channel`, `status` and `signups`.

`W/admin/server/prospects/assignProspectRef.ts`:

```ts
export type AssignRefOutcome =
  | { ok: true; ref: string }
  | { ok: false; error: 'not_found' | 'not_allowed' };
```

## State of one prospect's link

| Status                    | Channel | `ref`   | Queue card shows        | Action `createProspectLink` | `Prospectos` row       |
| ------------------------- | ------- | ------- | ----------------------- | --------------------------- | ---------------------- |
| `new`/`qualified`         | off X   | any     | nothing                 | refused (`not_allowed`)     | "Copiar link" if `ref` |
| `approved`                | off X   | none    | "Gerar link"            | stores a `ref`              | "—"                    |
| `approved`                | off X   | stored  | the link, "Copiar link" | answers the stored `ref`    | "Copiar link"          |
| `approved`                | X       | any     | (not in the queue)      | refused                     | "Copiar link" if `ref` |
| `contacted` and later     | off X   | stored  | (left the queue)        | refused                     | "Copiar link"          |
| `declined`                | any     | any     | (left the queue)        | refused                     | "Copiar link" if `ref` |
| `do_not_contact` (erased) | any     | cleared | (left the queue)        | refused                     | "—"; not in the panel  |

## Panel rows

| Case                                                 | Row in `Cadastros por link`                                   |
| ---------------------------------------------------- | ------------------------------------------------------------- |
| Source with sign-ups, no prospect (`x`, `instagram`) | source, "—", count, date (unchanged)                          |
| Off-X prospect with a `ref` and sign-ups             | the `ref`, `<name> · <canal>`, count, date                    |
| X prospect with a `ref` and sign-ups                 | the `ref`, `@handle`, count, date (unchanged)                 |
| Prospect with a `ref` and no sign-up                 | the `ref`, the prospect, 0, "—"                               |
| Erased prospect (status `do_not_contact`)            | not listed; its old sign-ups show under their source with "—" |
| Sign-ups with source `website`                       | not listed (unchanged)                                        |
