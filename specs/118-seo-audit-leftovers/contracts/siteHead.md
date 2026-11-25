# Contract: the site's head

For every page under `app/(site)/` (home, partners, supporters, privacy, ranking):

- No `<meta name="keywords">` (FR-001, SC-001).
- Everything else in the head is as before (FR-002), in particular on the home page:
  - title, description, canonical and Open Graph from `app/(site)/page.tsx`;
  - `<meta name="robots" content="index, follow">` and the googleBot rules;
  - the Google site verification tag;
  - `authors`, `creator`, `publisher`, the `contact:email` meta and `format-detection`;
  - the JSON-LD scripts.

The game's pages (`app/play/layout.tsx`), `/maintenance` and `/admin` have never carried a keywords
meta and still do not.
