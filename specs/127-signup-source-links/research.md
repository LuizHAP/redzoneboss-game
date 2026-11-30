# Research: Sign-up Source Links for Prospects Off X

Read on `origin/main` (`ddff87e0`) in `.worktrees/red-127`, 2026-11-30. `W` is `packages/website`.

## R1. How the `ref` is made

**Decision**: one pure function, `prospectRefFromHandle(handle, channel, taken)` in
`W/admin/lib/prospects/prospectRef.ts`:

1. Take the handle (`[a-z0-9_-]{1,60}` off X) and turn each `_` into `-`.
2. Cut to 40 characters, then drop trailing `-`.
3. If fewer than 2 characters remain, pad with the channel: `reddit-a`; an empty result becomes the
   channel alone (`reddit`). Cut and trim again.
4. If the candidate is in `taken`, try `-2`, `-3`, and so on, shortening the base so the whole stays
   at 40 characters at most (`<base cut to 40 - suffix length, trailing "-" dropped>-<n>`).

The result matches `^[a-z0-9-]{2,40}$`, the rule of `refSchema`, `readCampaign` and the
`partner_prospects_ref_format` check. The function has no I/O: `taken` is a set the caller reads.

**Rationale**: the handle off X is already a slug of the channel and the name
(`prospectSlug` in `prospectIdentity.ts`, e.g. `reddit-r-football-gm`), so it is readable, unique
among prospects and already near the `ref` rule; only `_` and the length differ. A readable `ref`
is what the owner chose (spec, Clarifications 2026-11-30) and what the panel's source column needs.
Keeping the function pure makes the length, `_`, padding and collision rules a table test.

**Alternatives considered**:

- An opaque code (`p-4f9k2`): hides the name, which the handle kept after an erase request does not
  protect anyway, but makes the source column unreadable. The owner decided against it.
- Letting the database check alone reject a bad `ref`: the error would reach the owner as "failed"
  with no reason. Rejected.
- Reusing `prospectSlug`: it makes a slug from a channel and a name, with a 60-character limit and
  `_` allowed, which is the handle's rule, not the `ref`'s.

## R2. The link and where it points

**Decision**: one pure function, `buildProspectLink(ref, channel, baseUrl = SITE_CONFIG.url)` in
`W/admin/lib/prospects/prospectLink.ts`, returning
`<baseUrl>/?ref=<ref>&utm_source=<ref>&utm_medium=<channel>&utm_campaign=prospeccao`, built with
`URLSearchParams` in that key order. The campaign name is one exported constant,
`PROSPECT_CAMPAIGN = 'prospeccao'`.

**Rationale**:

- The site's home captures the campaign (`CampaignCapture` is mounted in `app/(site)/layout.tsx`);
  `/play` and `/ranking` do not capture it (RED-130 Findings), so the link points at the home.
- `signupOrigin` makes `ref` win over `utm_source`, so `source = <ref>`. `utm_medium` and
  `utm_campaign` fill their own columns. `utm_source` repeats the `ref` because posthog-js does not
  treat `ref` as a campaign parameter (`CAMPAIGN_PARAMS` has no `ref`, `custom_campaign_params` is
  `[]`): without it PostHog could not break pageviews down by prospect.
- A test reads the built link back with `readCampaign` and `signupOrigin` and expects
  `source = <ref>`, `utmMedium = <channel>`, `utmCampaign = prospeccao`, so the two cannot drift.
- The base URL is a parameter with the site's address as default, so a test can pin it without
  touching the environment.

**Alternatives considered**:

- Putting only `ref` in the link: works for the panel, leaves PostHog blind. Rejected.
- A short link like `/x` and `/ig` (`shortLinks.ts`): those are redirects in `next.config` and
  would need a deploy for each prospect. Rejected.
- Storing the full link on the prospect: a second source of truth for what `ref` already says, and a
  stale value if `SITE_CONFIG.url` changes. The link is computed (spec, Key Entities).
- Putting the link in the saved message `dm`: the spec forbids it (FR-005); the owner pastes.

## R3. Where the `ref` is assigned, and why it cannot double

**Decision**: a Server Action `createProspectLink` (`W/admin/server/actions/createProspectLink.ts`),
`'use server'`, built with `adminAction` like the other queue actions, calls
`assignProspectRef(db, { id })` in `W/admin/server/prospects/assignProspectRef.ts`:

1. Read the prospect. Unknown id: `not_found`. An X prospect or a status other than `approved`:
   `not_allowed`.
2. If it has a `ref`, answer it; nothing is written.
3. Otherwise read `taken` (R3a), derive the candidate and run
   `update partner_prospects set ref = :candidate where id = :id and ref is null returning ref`.
4. If the update matched nothing, another request set it first: read and answer that `ref`.
5. If the unique constraint rejects the candidate (Postgres `23505`, found through Drizzle's wrapper
   by `isUniqueViolation`), read `taken` again and retry once; a second failure surfaces as the
   action's generic "failed".

`queueChanges.ts` is not extended: it is 149 lines and the limit is 150.

**Rationale**: `where ref is null` makes the write idempotent, so two presses or two admins end with
one `ref` and the same link, with no transaction or lock. The guard sits in the statement, not in a
prior read. The unique constraint is the last guard against two prospects racing for one candidate.
The action refuses an X prospect because the Grok bot's flow and the owner's hand-made links stay as
they are (RED-123, RED-126; spec, Clarifications).

**R3a. What "taken" holds**: every stored `partner_prospects.ref`, every distinct
`newsletter_signups.source`, `website`, and the values of `SHORT_LINKS` (`x`, `instagram`).
`readTakenRefs` (`W/admin/server/prospects/readTakenRefs.ts`) builds the set. A `ref` that equals an
existing source would take over that source's sign-ups: the panel and `listProspects` count the
sign-ups whose `source` equals the `ref`, so a prospect called `instagram` would show the profile
link's sign-ups as its own. This extends FR-002's "unique among stored refs"; the spec is amended
(FR-002, Edge Cases) and the table in `plan.md` says so.

**Alternatives considered**:

- Assign the `ref` at approval (`approveProspect`): never-approved prospects would get links, and the
  prospects approved by RED-126 would stay without one. Rejected in the spec (Clarifications).
- Read, then insert in a transaction: heavier and still needs the constraint. Rejected.
- `select ... for update`: PGlite and the pooled connection add nothing over the guarded update.
- Failing on a collision instead of suffixing: the owner would see "failed" for a normal case such as
  two forums named alike. Rejected.

## R4. The panel reads every prospect with a link

**Decision**: `listSignupSources` keeps raw SQL (`queryRows`, as today) and becomes a full join of two
sets:

- `sources`: `newsletter_signups` grouped by `source`, excluding `null` and `website`, with the count
  and the last date (today's query);
- `linked`: `partner_prospects` with a `ref` and a status other than `do_not_contact`, with handle,
  name and channel.

Joined on `ref = source`, ordered by sign-ups then source. A prospect with no sign-up comes with
`signups = 0` and `lastAt = null`. `SignupSourceRow` gains `prospectName` and `prospectChannel`, and
`lastAt` becomes nullable; `formatAdminDate` already prints "—" for `null`.

**Rationale**: the data already exists; the screen only could not read it. A full join gives one row
per source or prospect link with no second query and no merge in code. Excluding `do_not_contact`
keeps an erased prospect (its `ref` is cleared, status `do_not_contact`) out of the list while its
old sign-ups stay under their source with "—" and no name (spec, US2 scenario 5).

`signupSourcesScreen.tsx` shows `@handle` for an X prospect, `<name> · <channel label>` for any
other, and "—" when the source has no prospect. `CHANNEL_LABELS` already exists in
`prospectLabels.ts`.

**Alternatives considered**:

- Two queries merged in TypeScript: more code, the order rule is repeated. Rejected.
- Reusing `listProspects`: it returns 25 columns per prospect and no source with no prospect.
  Rejected.
- Adding a "Canal" column: the spec's design source says the table gains none; one cell holds both.

## R5. The copy button, shared by the queue and the pipeline

**Decision**: a client component `CopyLinkButton` (`W/admin/components/copyLinkButton/`) with props
`{ link: string; alwaysShow?: boolean }`. It renders the "Copiar link" button, a `role="status"` line
and, when `alwaysShow` is set or the clipboard refused, the link in a selectable `code` element. The
queue card's `ProspectLinkBlock` uses it with `alwaysShow`; the pipeline row uses it without, so the
table stays compact and shows the text only when copying failed.

The block (`W/admin/screens/queueScreen/components/queueCard/components/prospectLinkBlock/`) holds the
"Gerar link" button and its pending and message state, and keeps the created `ref` in state so the
link shows at once, before the page's refresh brings the stored row.

**Rationale**: the same copy-with-fallback logic would otherwise exist twice (the queue's
`Copiar mensagem` and `ProspectMessages` already differ: one catches the refusal, the other does not).
One component, one test. `queueCard.tsx` is 176 lines; putting the block in its own folder keeps it
under 200 (STYLE_GUIDE: sub-components in `components/subName/subName.tsx`).

**Alternatives considered**:

- A `useCopy` hook: the shared part includes the markup, and a hook alone would leave the two
  screens building the same status line. Rejected for now; a hook is the next step if a third use
  appears.
- Changing `ProspectMessages` and `Copiar mensagem` to use the new component: an unrelated refactor
  (constitution I). Rejected.

## R6. Documentation and PostHog

**Decision**: write `docs/marketing/SIGNUP_ATTRIBUTION.md` in Portuguese from
`contracts/posthogSource.md`, and edit "Do aceite ao link" of `docs/marketing/PARTNER_OUTREACH.md` to
say that the panel makes the link for a prospect off X (the hand-made `?ref=` for a partner who
applies on `/partners` stays). The document says, for each of `$pageview`, `newsletter_signup`,
`account_created` and `link_clicked`, whether it carries the source and in which property, which
properties were confirmed in code and which need a check in PostHog, and what is PENDING OWNER
APPROVAL.

**Property names**, confirmed in `posthog-js` 1.320.0's code (see `plan.md`): the event property is
`utm_source` (no `$`), the session's entry is `$session_entry_utm_source`, the person's first is
`$initial_utm_source`, `ref` is only in `$current_url`. The spec's first draft said `$utm_source`; it
is corrected there. A chart on the prospect counts visits, not sign-ups; the sign-ups per prospect are
the panel's.

**Rationale**: the issue asks the Marketing to build the PostHog panels; they need the names, the
limits and an honest list of what was not seen in the real project.

**Alternatives considered**: a PostHog dashboard chart now. The catalog has no event for it and the
spec's Measurement decided against a new event; `catalogCoverage.test.ts` would also need a chart for
any new event. Rejected.

## R7. What this change does not touch

**Decision**: no change to `signupForm`, the waiting-list route, `campaignCapture`, `readCampaign`,
`signupOrigin`, the policy, `eventProperties.ts`, the dashboards or the schema. A task at the end
checks the diff for those paths (SC-003).

**Rationale**: the issue's "Pronto quando" and its risk say any form or policy change needs the
founder's approval first. The browser event's origin and the policy wording are PENDING OWNER APPROVAL
in the spec's Open Questions.

**Alternatives considered**: adding the origin to `newsletter_signup` now. It edits the form
component and sends the origin to PostHog, which the policy does not mention. The owner's default
(2026-11-30) is not to.

## R8. What the revert check removes, and the test that must fail

See `quickstart.md` section 2. The rule (constitution II): each behaviour is removed in turn, the
named test is seen failing with the original symptom, the behaviour is put back and the test passes.
