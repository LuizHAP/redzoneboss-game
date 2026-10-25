# Implementation Plan: The Owner Runs the Partner Pipeline From /admin, Fed by the Grok Bot

**Branch**: `lpansarini/red-61-area-admin-com-pipeline-de-prospectos-de-parceiros` |
**Date**: 2026-10-24 | **Spec**: [spec.md](./spec.md)

## Summary

Two tables (`partner_prospects`, `partner_prospect_status_changes`) behind RLS with no policy. One
pure review of a round (`admin/lib/prospects/reviewProspectRound.ts`) serves the paste preview, the
paste action and the bot's route. `/admin/partners` gets three tabs (pipeline, applications,
sign-ups by link) and a paste page. Design: Claude Design v10, artboards "Parceiros" and "Colar
rodada".

## Decisions

- **D1. The round's format** is the JSON block the owner asked the bot for on 2026-10-24 (in the
  spec). The briefing's human table and DM blocks stay in the chat; only the JSON is parsed.
- **D2. A stored prospect is never overwritten.** A later round's entry for a stored handle is
  "already in the pipeline", whatever else it says. Duplicate handles or links in one round, or a
  link another prospect holds, are invalid with the reason. `on conflict do nothing` settles a race.
- **D3. Handles** are stored lowercased without "@", under X's rule `^[a-z0-9_]{1,15}$`; partner
  links follow the briefing's `^[a-z0-9-]{2,40}$`. Both rules are database checks too.
- **D4. The bot's route** `POST /api/admin/prospects` sits outside `/admin` (the proxy's admin 404
  is for pages) and authenticates only with `Authorization: Bearer <PROSPECTS_API_TOKEN>`, compared
  in constant time over SHA-256 digests. 503 without the variable, 401 wrong token, 413 above
  256 KB, 400 bad round, 200 with `{ added, existing, invalid }`. Rows from it have source `bot` and
  no `added_by`.
- **D5. Status history**: setting a status that differs updates `status`/`status_at` and adds a
  history row in one transaction; setting the same status changes nothing.
- **D6. Sign-ups by link**: `newsletter_signups.source` already holds a partner's `ref` or the UTM
  source (`lib/campaign/signupOrigin`), so a prospect's sign-ups count rows whose source is its
  link, and the links tab groups every non-"website" source.
- **D7. Enum lists in the browser**: `admin/lib/prospects/prospectValues.ts` repeats the database's
  lists with `satisfies` against the schema's types, so the client bundle does not pull Drizzle.

## Owner steps (outside the code)

1. Create the token (`openssl rand -hex 32`), set it as `PROSPECTS_API_TOKEN` in Vercel production
   and redeploy.
2. Give the bot the URL `https://redzoneboss.com/api/admin/prospects` and the token in its masked
   secret field (it becomes `REDZONE_API_TOKEN` there), with the routine running
   `curl -X POST -H "Authorization: Bearer $REDZONE_API_TOKEN" -H "Content-Type: application/json" --data @rodada.json <url>`.
