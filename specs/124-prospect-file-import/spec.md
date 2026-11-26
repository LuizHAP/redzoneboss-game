# RED-124: Import prospects from the Marketing's table or a CSV

**Linear**: RED-124. **Status**: In review (PR RED-124, 125 e 126 juntos, sobre a RED-123 já na main).

## What changed

`/admin/partners/import` (and the review behind it) now reads, besides the Grok bot's JSON round, a
**Markdown table** (the Marketing's `redzone_prospectos_publicos.md`) or a **CSV**, with the
columns in Portuguese or English. The text is turned into the same round the review already knows,
so the preview, the duplicate rules and the storing are the ones of RED-123/125. Nothing is stored
until an admin confirms. There is no CLI: the database credentials stay on Vercel.

| Column (any of)                | Becomes                                                                     |
| ------------------------------ | --------------------------------------------------------------------------- |
| `nome/handle`, `nome`, `name`  | name (the handle is `channel-name` as a slug)                               |
| `canal`, `channel`             | channel (`Discord`, `fórum`, `Steam group`, `podcast/YouTube` → first word) |
| `link`, `url`                  | url; `[localizar]`, `—` or empty is no link (never invented)                |
| `tipo`, `kind`                 | kind (`comunidade`→community, `creator/mídia`→creator, `mídia`→media)       |
| `evidência`, `why`             | why                                                                         |
| `nota de fit`, `nota`, `score` | score 1-5                                                                   |
| `idioma`, `language`           | language                                                                    |
| `abordagem`, `notes`           | notes                                                                       |
| `rascunho`, `dm`, `draft`      | dm; `igual ao N` is row N's draft; `—` or "redigir…" is none                |
| `fonte`, `source_url`          | source link                                                                 |
| `#`                            | row number, only to resolve `igual ao N`                                    |

Rows with no channel or name, a bad score or a bad link are listed as invalid with the reason.
A prospect with no link is told apart by its slug. Everything enters as `new`, never approved.

## Check with the real file

The 16 prospects of `redzone_prospectos_publicos.md` review as 16 new, 0 invalid (three of them,
BONIZONE, Snap e Resenha and NFL Brasil, with no link yet). Importing the table twice stores each
once.

## Tests

`prospectFileToRound.test.ts` (table, CSV, drafts, `[localizar]`, text that is no table) and
`prospectFileImport.test.ts` (the admin action end to end, no duplicates, admin only).
