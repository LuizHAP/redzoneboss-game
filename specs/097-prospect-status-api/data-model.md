# Data Model: The Partner Bot Updates a Prospect's Status Through the API

## partner_prospects (unchanged)

| Field       | Use here                                                     |
| ----------- | ------------------------------------------------------------ |
| `id`        | the panel's key for a change                                 |
| `handle`    | the bot's key: lowercase, no `@`, `^[a-z0-9_]{1,15}$`        |
| `source`    | `paste` or `bot`: how the prospect arrived (backfill, R2)    |
| `status`    | one of the seven statuses                                    |
| `status_at` | when the current status was set; moves only on a real change |

## partner_prospect_status_changes (two new columns)

| Field         | Type                        | Rule                                                                |
| ------------- | --------------------------- | ------------------------------------------------------------------- |
| `id`          | uuid                        | unchanged                                                           |
| `prospect_id` | uuid → partner_prospects    | unchanged                                                           |
| `status`      | text, one of the statuses   | unchanged                                                           |
| `changed_by`  | uuid → users, nullable      | the admin when `source = 'admin'`; null when `source = 'bot'`       |
| `source`      | text, `admin` \| `bot`, new | not null, default `admin`; check constraint on the two values       |
| `note`        | text, nullable, new         | at most 500 characters (check constraint); only from the bot's call |
| `created_at`  | timestamptz                 | unchanged; equals the prospect's new `status_at`                    |

### Migration (one file, generated, plus the backfill)

1. `add column source text not null default 'admin'` with the check `source in ('admin','bot')`.
2. `add column note text` with the check `note is null or char_length(note) <= 500`.
3. Backfill: `source = 'bot'` on the earliest change of each prospect whose `source = 'bot'`, when that change is `new` and has no author. A later authorless change is a deleted admin's and stays `admin`.

Both columns are additive with a default or nullable, so the release running until the deploy keeps
inserting rows (constitution V, memory rule "migrations never break production").

## A status change (the rule both callers share)

```text
input:  prospect (id from the panel, or handle from the bot), status, note?, author
        author = { source: 'admin', userId } | { source: 'bot' }
1. find the prospect (by id or by normalized handle)       → not found: no write
2. update status, status_at = now()  where status <> new   → no row updated: nothing changed
3. if updated: insert one status change (status, source, changed_by, note)
4. return { changed, status, statusAt }
```

All in one transaction. Two equal calls racing: step 2 lets only one update the row, so only one
change is inserted (SC-004).

## ProspectRow (panel, three new fields)

| Field         | Type                       | From                                             |
| ------------- | -------------------------- | ------------------------------------------------ |
| `statusBy`    | `'bot' \| 'admin' \| null` | latest change's `source`; null with no change    |
| `statusAdmin` | `string \| null`           | the admin's `username` when `statusBy = 'admin'` |
| `statusNote`  | `string \| null`           | latest change's `note`                           |
