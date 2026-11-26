# RED-125: The prospects route takes channels off X

**Linear**: RED-125. **Status**: In review (PR RED-124, 125 e 126 juntos, sobre a RED-123 já na main).

## What changed

`POST /api/admin/prospects` (bearer `PROSPECTS_API_TOKEN`) takes, besides the Grok bot's X accounts
(unchanged: no `channel`, or `"channel": "x"`), prospects found elsewhere, which the Marketing and
the routines post. An item with a `channel` other than `x` is read by `otherProspectSchema`:

| Field                                       | Rule                                                                                                |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `channel`                                   | `discord`, `reddit`, `forum`, `steam`, `podcast`, `youtube`, `instagram`, `tiktok`, `site`, `other` |
| `name`, `kind`, `score` (1-5)               | required; `kind` also takes `player`, `community`, `media`                                          |
| `url`                                       | required, http(s); its normalized form (`url_key`) is the identity                                  |
| `language`                                  | `pt`, `en`, `other`, or empty                                                                       |
| `band`                                      | optional, `unknown` when absent                                                                     |
| `sourceUrl`, `why`, `notes`, `dm`, `review` | optional                                                                                            |

The handle is made by the server: `prospectSlug(channel, name)`. A prospect whose link key or slug
is stored, or came earlier in the round, is reported as `existing` (or `Repetido na rodada`), never
stored twice. Everything enters as status `new`; the route cannot approve or mark a contact (a
`status` in the body is ignored). The answer is the same as for X: `{ added, existing, invalid }`.

## Call

```bash
curl -X POST https://redzoneboss.com/api/admin/prospects \
  -H "authorization: Bearer $PROSPECTS_API_TOKEN" \
  -H "content-type: application/json" \
  -d '{"round":"2026-11-25","prospects":[{"channel":"reddit","name":"r/Football GM","kind":"community","url":"https://www.reddit.com/r/Football_GM/","language":"en","why":"Fãs de GM de futebol americano","score":4}]}'
```

A round holds at most 100 prospects and 256 KB.

## Tests

`reviewProspectRound.test.ts` (off-X cases) and `prospectRoundElsewhere.test.ts` (the route: stored
as new with the link key, duplicate link, X account in the same round, unknown channel, 401). The
tests of the bot's X rounds pass unchanged.
