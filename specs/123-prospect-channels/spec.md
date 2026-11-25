# RED-123: Prospects off X, with a link key and a contact history

**Linear**: RED-123. **Status**: In review.

## Why

`partner_prospects` held only X accounts the Grok bot finds. The Marketing also finds players,
communities and media on Discord, Reddit, forums and podcasts. Their messages are sent by hand, so
the owner needs one place that keeps them all, refuses a duplicate and remembers each contact.

## What changed (additive; the bot's routes are unchanged)

- `partner_prospects`: `channel` (default `x`), `url`, `url_key` (unique, the normalized link),
  `language`, `source_url`, `last_contact_at`.
- The handle format depends on the channel: X keeps `^[a-z0-9_]{1,15}$`; any other channel takes a
  slug `^[a-z0-9_-]{1,60}$` (a slug cannot collide with an X handle, which has no `-`).
- New kinds `player`, `community`, `media`; new band `unknown`; new statuses `qualified`,
  `approved`, `contacted`, `do_not_contact`.
- `partner_prospect_contacts`: each contact with date, channel, text and who marked it. RLS on, no
  policy: only the admin panel and the routes read it.
- `normalizeProspectUrl` and `prospectSlug` (`admin/lib/prospects/prospectIdentity.ts`).

## Rules

- A prospect with status `contacted` or `do_not_contact` never comes back to a queue by itself
  (the queue itself is RED-126).
- A removal request erases the prospect's personal data and keeps only its `url_key`/handle with
  status `do_not_contact` (owner's default, 2026-11-25). The erase action is part of RED-126.
- Nothing here sends a message. The Grok bot's DMs on X stay as they are (owner's decision).

## Tests

`partnerProspects.test.ts` (defaults, handle format per channel, duplicate link key, channel and
language checks, new statuses, contact history hidden from the data API and removed with the
prospect) and `prospectIdentity.test.ts`.
