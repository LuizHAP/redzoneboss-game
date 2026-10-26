# Quickstart: Validating the Prospect Status API

## Prerequisites

- The worktree `.worktrees/red-97` with its `yarn install`, `.env`, `.env.development.local` and
  `yarn husky`.
- Local Supabase running and the dev servers running from this worktree (never started by an agent).
- After pulling the migration: `yarn db:reset`, then restart the site.
- `PROSPECTS_API_TOKEN` set in `.env.development.local` (any value locally).

## 1. Automated checks

```bash
yarn test:website   # the route, the shared status change, the panel row, the listing
yarn typecheck && yarn lint && yarn prettier --check .
```

| Scenario (spec)         | Expected                                                                   | Where                               |
| ----------------------- | -------------------------------------------------------------------------- | ----------------------------------- |
| US1 AS1, FR-004         | `new` → `dm_sent`: status, time, one change with source `bot`              | route test                          |
| US1 AS2, FR-005, SC-004 | the same call twice: one change, same time, second answer `changed: false` | route test                          |
| US1 AS3                 | note kept on the change                                                    | route test                          |
| US1 AS4, FR-002         | `@BearsSofrencia` finds `bearssofrencia`                                   | route test                          |
| US3, FR-007, SC-003     | 503, 401, 413, 400 per field, 404: nothing written                         | route test                          |
| FR-008                  | token compare shared with the round route                                  | round route tests still pass        |
| US2, FR-009             | listing gives source, admin username and note of the latest change         | `pipeline.test.ts`                  |
| US2, FR-010             | an admin's change in the panel records source `admin` and the admin        | `pipeline.test.ts`                  |
| US2 AS1–AS2             | the row shows "pelo bot" / "por <admin>" and the note                      | `partnersScreen.test.tsx`           |
| Migration               | existing bot-round `new` rows read `bot`; old inserts still work           | migration test on the test database |

## 2. Against the running site (`http://localhost:3000`)

1. In `/admin/partners/import`, paste a round with `@bearssofrencia` (or let a test round in).
2. Move it with the API:

   ```bash
   curl -sS -X POST http://localhost:3000/api/admin/prospects/status \
     -H "Authorization: Bearer $PROSPECTS_API_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"handle":"@BearsSofrencia","status":"dm_sent"}'
   ```

   Expect `"changed":true`. Run it again: `"changed":false`.

3. Open `/admin/partners`: the row shows "DM enviada", "desde <hora> · pelo bot".
4. Send `{"handle":"bearssofrencia","status":"replied","note":"e-mail para o invite: x@y.com"}`:
   the row shows "Respondeu" and the note.
5. Change the status in the panel's select: the row shows "por <seu usuário>".
6. Refusals: no header (401), a wrong token (401), `"handle":"ninguem"` (404),
   `"status":"done"` (400, field `status`): the row did not move.

## 3. After the merge (owner)

1. The migration reaches the real project on the push to main; `yarn deploy:website` publishes the
   route.
2. Give the bot the `curl` and the status table from `contracts/prospectStatusApi.md`, with the
   production address `https://redzoneboss.com/api/admin/prospects/status`.
3. Mark @BearsSofrencia and @RamsNewsBR as `dm_sent` (they got their DMs on 2026-10-26) and check
   the panel.
