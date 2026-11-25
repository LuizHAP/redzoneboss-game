# Contract: player page links

## Leader row → player page

`/play/players/<playerId>?from=standings&category=<StatCategory>`

- `playerId`: the leader's id, URI-encoded.
- `category`: the key of the category on screen (`passingYards`, `rushingYards`, ... as in
  `STAT_CATEGORIES`).

## Player page → back link

| `from`                   | `category`         | Back link text   | Back link target                                | `player_page_viewed.source` |
| ------------------------ | ------------------ | ---------------- | ----------------------------------------------- | --------------------------- |
| `standings`              | a valid key        | ← League leaders | `/play/standings?tab=players&subTab=<category>` | `standings`                 |
| `standings`              | missing or unknown | ← League leaders | `/play/standings?tab=players`                   | `standings`                 |
| `news`                   | ignored            | ← League news    | `/play/news`                                    | `news`                      |
| missing or anything else | ignored            | ← League news    | `/play/news`                                    | `direct`                    |

The "All league leaders →" link on the page stays `/play/standings?tab=players` in every case.
