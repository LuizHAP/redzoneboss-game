# Quickstart: validating the launch marketing work

Run from `.worktrees/red-56`. The agent never starts the dev servers; steps 3 to 6 use the user's
stack running this branch.

## 1. Gates

Through `rtk proxy`, judged by exit code: `yarn install --immutable`, `yarn typecheck`, `yarn lint`,
`yarn lint:arch`, `yarn prettier --check .`, `yarn build`, `yarn test`. The suites cover the
campaign rules, both routes, the pages' content and both migrations on PGlite.

## 2. Migrations

`git diff origin/main -- supabase/migrations` shows the three sign-up columns and the
`partner_applications` table with its policies, nothing else. Apply them locally with
`supabase migration up` (keeps the local data).

## 3. Origin of a sign-up

1. Open `http://localhost:3000/partners?ref=teste-parceiro`, then the home page, and sign up with a
   test email.
2. `select source, utm_medium, utm_campaign from newsletter_signups order by created_at desc limit 1`
   gives `teste-parceiro`.
3. Repeat in a fresh tab with `/?utm_source=x&utm_medium=social&utm_campaign=beta-2026`: `x`,
   `social`, `beta-2026`.
4. A fresh tab with no parameters: `website`.

## 4. Partner application

Fill `/partners`'s form with a test email and send: the confirmation shows, and one row is in
`partner_applications` with the visit's origin. Send it again: same confirmation, still one row.
Uncheck consent: the form shows the error and stores nothing.

## 5. Pages

- `/privacy` reachable from the sign-up's legal line, the partner form and every footer; each
  topic of the contract present.
- `/supporters` shows the empty state with a link to `/partners`.
- `/partners`, `/supporters` and `/privacy` show the site header and the footer; the header's links
  go to the home page sections.
- The footer's "Contato" and the FAQ's last answer open an email to the project.
- No WhatsApp or Discord link with the variables unset.
- The media kit's six downloads open.

## 6. Documents

`docs/marketing/` holds the three files; every post fits 280 characters (link = 23); a search for
`NFL|AFC|NFC|Super Bowl|R\$` in the posts finds nothing.

## 7. After the merge

The automatic publish (RED-58) puts the pages on redzoneboss.com; Supabase applies the migrations to
the real project. The owner then works through `docs/marketing/LAUNCH_PLAN.md`'s checklist.
