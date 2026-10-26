# Contract: `POST /api/admin/prospects/status`

The Grok bot sets one prospect's status. Same token as the round route (`POST
/api/admin/prospects`).

## Request

- **Header**: `Authorization: Bearer <PROSPECTS_API_TOKEN>`
- **Header**: `Content-Type: application/json`
- **Body** (at most 4 KB):

```json
{
  "handle": "@BearsSofrencia",
  "status": "dm_sent",
  "note": "DM sobre a parceria, link ?ref=sofrencia"
}
```

| Field    | Required | Rule                                                                                         |
| -------- | -------- | -------------------------------------------------------------------------------------------- |
| `handle` | yes      | the X handle, with or without `@`, any case; after that X's rule: letters, digits, `_`, 1–15 |
| `status` | yes      | `new`, `dm_sent`, `follow_up`, `replied`, `accepted`, `declined` or `stalled`                |
| `note`   | no       | text up to 500 characters; blank is the same as absent                                       |

What each status means, for the bot's prompt:

| Status      | When                                                      |
| ----------- | --------------------------------------------------------- |
| `new`       | found, not contacted yet                                  |
| `dm_sent`   | the first DM went out                                     |
| `follow_up` | a follow-up went out after no answer                      |
| `replied`   | the prospect answered (the note says what, or the e-mail) |
| `accepted`  | the prospect agreed to the partnership                    |
| `declined`  | the prospect said no                                      |
| `stalled`   | stopped answering after the follow-up                     |

## Answers

Checked in this order; the first that applies answers.

| Status | Body                                                              | When                                            |
| ------ | ----------------------------------------------------------------- | ----------------------------------------------- |
| 503    | `{ "error": "not_configured" }`                                   | the server has no `PROSPECTS_API_TOKEN`         |
| 401    | `{ "error": "unauthorized" }`                                     | no bearer, or not the token                     |
| 413    | `{ "error": "too_large" }`                                        | body over 4 KB                                  |
| 400    | `{ "error": "invalid", "field": "body" }`                         | not JSON, or not an object                      |
| 400    | `{ "error": "invalid", "field": "handle" \| "status" \| "note" }` | that field breaks its rule                      |
| 404    | `{ "error": "not_found" }`                                        | no prospect with that handle                    |
| 200    | `{ "changed": true, "handle", "status", "statusAt" }`             | the status changed now                          |
| 200    | `{ "changed": false, "handle", "status", "statusAt" }`            | it already had that status; nothing was written |

`handle` in the answer is the stored one (lowercase, no `@`); `statusAt` is an ISO 8601 date.

A refusal writes nothing. No answer carries data about any other prospect.

## Example

```bash
curl -sS -X POST https://redzoneboss.com/api/admin/prospects/status \
  -H "Authorization: Bearer $PROSPECTS_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"handle":"@BearsSofrencia","status":"dm_sent"}'
# {"changed":true,"handle":"bearssofrencia","status":"dm_sent","statusAt":"2026-10-27T15:24:00.000Z"}
```
