# Quickstart: validating the site's new design

Run everything from `.worktrees/red-54`. Agents never start the user's dev stack (`yarn dev`). The
site-only check below runs on port 3100.

## 0. Design references (before building)

The design is in Claude Design's present mode in Chrome, signed in. Take full-page captures at a
1440 px and a 400 px window, in Portuguese and in English (the `lang` tweak). Keep them in the
session's scratchpad, not in the repository. Confirm that the file version is still
`1791544772236193` ([research R1](research.md)).

## 1. Gates (FR-020)

```bash
yarn install --immutable
yarn typecheck && yarn lint && yarn lint:arch
yarn prettier --check .
yarn build
yarn test
```

Judge them by exit code; `rtk` filters their output, so run them through `rtk proxy`.

## 2. The page against the design (FR-001…FR-004, SC-001, SC-002)

1. Start the site only: `npx next dev -p 3100` in `packages/website`, or ask the user to run
   `yarn dev` from this worktree.
2. Capture `/` with `playwright-cli` at 1440 and 400 px, with the browser in Portuguese and in
   English.
3. Compare each section with step 0's captures and with [contracts/page.md](contracts/page.md):
   order, anchors, colors, fonts, sizes and spacing. Record every difference in `tasks.md`'s
   deviation list, as intentional (with its reason) or as a gap.
4. Check that 320, 400, 760, 1024 and 1440 px all have `scrollWidth <= innerWidth`.

## 3. Behaviour (US1–US3)

1. **Header and top links**: Prévia, Recursos and FAQ land on their sections, below the sticky
   header. "Receber novidades" and "Entrar na lista" land on the card with the cursor in the name
   field.
2. **FAQ**: the first item starts open. Opening another closes it. It works with Tab and Enter.
3. **Language**:
   - Accept-Language `pt-BR` → Portuguese with PT marked; `en-US` → English with EN marked.
   - Switching changes every text and the page title, and a reload keeps the choice.
   - The switch posts a plain form; the server renders it with `name="lang"`.
4. **Signup**, against the local Supabase:
   - a new address → confirmation, and the row is in `newsletter_signups`;
   - the same address again → the same confirmation, and no second row;
   - an invalid email → the design's message and a red border;
   - six quick attempts → the rate-limit message.

   Delete the test rows afterwards.

5. **Theme**: with `theme=light` saved in localStorage, `/` is dark. `/jogar` still follows the
   player's theme when the game flag is on.

## 4. Game button (US4, FR-013)

1. Flag off (`update feature_flags set enabled=false where key='game'`): no game button, and
   "Ver o jogo" is present.
2. Flag on, signed out: "Jogar" in the header (wide only) and in place of "Ver o jogo". In
   English, "Play".
3. Flag on, signed in: "Continuar"/"Continue" in both places.
4. Wait 15 s after each flag change: the site caches the flag's answer for 15 seconds.

## 5. What must not change (FR-017, FR-018, SC-007)

- `/` keeps its robots settings, Google verification, structured data and keywords. The title and
  description follow the language.
- In production mode, GA/GTM and PostHog still load. Locally, PostHog's page view and the
  `newsletter_signup` and `link_clicked` events still fire.
- Every `/jogar` screen looks as before: compare against the RED-46 references in the session's
  scratchpad, or a fresh capture from `main`.

## 6. Copy confirmation (FR-014)

Before the pull request, the user confirms or rewrites the FAQ answers and the features text listed
as open in [contracts/copy.md](contracts/copy.md). Record the answer in the spec's Clarifications.
