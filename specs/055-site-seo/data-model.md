# Data Model: The Site, Found by Search Engines

No table, migration or API payload changes.

- The `site-lang` cookie from RED-54 is no longer read or written. A browser that still holds it
  keeps it until it expires, without effect.
- `newsletter_signups` is unchanged. The API's validation messages become Portuguese (research R3).
