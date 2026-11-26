# RED-126: The weekly queue of prospects off X

**Linear**: RED-126. **Status**: In review (PR RED-124, 125 e 126 juntos, sobre a RED-123 já na main).

## What changed

A new tab, **Fila semanal** (`/admin/partners/queue`), in the partner area, behind the admin login
(`requireAdmin`: anyone else gets the not-found page). It lists up to **10** prospects off X
(`WEEKLY_QUEUE_SIZE`, the owner's default of 2026-11-25) that wait for a decision: status `new`,
`qualified` or `approved`; the approved first, then by score. The Grok bot's X accounts never
enter it; their flow and their automatic DMs are untouched.

Per prospect: channel, kind, language, score, the evidence and the approach, the link to open the
channel, and the message in an editable box.

| Button                | Does                                                                                                                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Salvar mensagem       | saves the edited message (`dm`)                                                                                                                                                           |
| Copiar mensagem       | copies it, so the owner sends it by hand                                                                                                                                                  |
| Aprovar               | `new`/`qualified` → `approved`, with its status history                                                                                                                                   |
| Marcar como contatado | only when approved: a row in `partner_prospect_contacts`, `last_contact_at`, status `contacted`                                                                                           |
| Descartar             | asks for a reason; status `declined` with the note "Descartado: …"                                                                                                                        |
| Apagar dados          | removal request: erases name (replaced by the handle), link, evidence, notes, messages, link ref and the names in the history; keeps the handle, the link key and status `do_not_contact` |

**Nothing is sent from here**: there is no send button, and no code path posts a message. A
prospect already contacted shows a warning; a `do_not_contact` one cannot be approved, discarded or
marked again. Every action is a Server Action that checks the admin first (`adminAction`), so a
player or a visitor gets "not found" and nothing changes.

The pipeline table now links a prospect off X to its own link (not `x.com/<handle>`) and shows its
channel.

## Decisions to confirm

- **Queue = `new`, `qualified` and `approved`.** `qualified` is optional: the owner may approve a
  `new` prospect straight away (the Marketing has no admin to qualify). Say if `qualified` should
  be required.
- **Discard reuses `declined`** (label "Recusou") with the reason in the note, to avoid another
  migration. A `discarded` status can come later.
- **PostHog events are not added**: this is an internal tool and the numbers come from the
  database. Say if the owner wants events (`prospect_approved`, `prospect_contacted`).

## Tests

`weeklyQueue.test.ts`, `queueChanges.test.ts` (database: approve once, draft, contact history,
discard, erase keeps only the do-not-contact record, no way back), `queueActions.test.ts` (player
and visitor change nothing), `queueScreen.test.tsx` and `partnerPages.test.tsx` (the page is
admin-only and cuts the queue at ten).
