# Quickstart: /admin Invites (RED-90)

## Automated

```bash
yarn workspace @endzone/database run test      # schema: admins, welcome_emails, revoked invites
yarn workspace @endzone/website run test       # site, game (admin screens) and server (PGlite) projects
yarn typecheck && yarn lint && yarn prettier --check .
```

The tests that carry the issue's "Pronto quando":

- only an admin opens `/admin` (pages and actions answer not found to anyone else);
- an invite from the panel stores the email and sends one welcome email; a repeated email is neither
  stored again nor emailed, also when two confirmations race;
- the panel's rows match the database (account, franchise, games, last access, email state);
- a revoked account is refused on its next game request and cannot sign up;
- the webhook moves a welcome email forward only, and refuses a bad signature.

## Local, by hand (servers already running; never start them)

1. `yarn db:reset`: the local account is invited and an admin.
2. Sign in at `http://localhost:3000/play/login`, open `http://localhost:3000/admin`: the panel with
   the local account's own invite.
3. Sign in with an account that is not an admin (or sign out): `/admin` answers the not-found page.
4. Convidar: paste `a@example.com, A@example.com; nope` plus the local account's email: the review
   shows 1 new, 1 already invited, 1 invalid. Confirm: the new row appears with the email failed
   ("email not configured"), since local has no `RESEND_API_KEY`.
5. Revogar the new invite: it shows revoked and leaves the totals; paste it again: the review says it
   will be restored.

## Production, after the merge and `yarn deploy:website` (owner)

1. Add yourself as admin in the SQL Editor (`data-model.md`, admins).
2. With the owner's go-ahead: create the Resend webhook and set `RESEND_WEBHOOK_SECRET` in Vercel
   (`research.md` R5), then redeploy.
3. Invite `delivered@resend.dev` and `bounced@resend.dev` (Resend's test inboxes): the rows reach
   delivered and bounced within a minute. Revoke both.
4. Paste the first wave's SQL (R6) and see the 8 partners as delivered.
