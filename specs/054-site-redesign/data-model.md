# Data Model: The Site's New Design

No table, migration or API payload changes.

## Newsletter signup (existing, unchanged)

`newsletter_signups`, written by `POST /api/signup`, holds the name, email, IP address, user
agent, source and creation time. The rules don't change:

- name: 2 to 100 letters and spaces;
- email: valid and at most 255 characters;
- an empty bot-trap field;
- five attempts per window.

The response to a repeated email, `success: true` with no new row, stays the same. Only the page's
reaction changes: the card now shows the design's confirmation and keeps it.

## Language choice (new, browser only)

- **Cookie** `site-lang`, valued `pt-BR` or `en-US`, with path `/`, a one-year max-age,
  `SameSite=Lax` and `HttpOnly` (only the server reads it). It is set by the switch's server
  action.
- **Resolution, in order**:
  1. a valid `site-lang` cookie;
  2. `Accept-Language` starting with `pt` → `pt-BR`;
  3. otherwise `en-US`.
- **Validation**: any other value is ignored, as if the cookie were absent, and the action rejects
  it.

## Copy

Static text in `lib/i18n.ts`, keyed as in [contracts/copy.md](contracts/copy.md), one object per
language with the same keys. The features and FAQ are ordered lists of title/text and
question/answer pairs.
