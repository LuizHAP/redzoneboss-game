---
description: 'Task list for RED-127: sign-up source links for prospects off X'
---

# Tasks: Sign-up Source Links for Prospects Off X

**Input**: Design documents from `specs/127-signup-source-links/`

**Prerequisites**: plan.md, spec.md (decisions in "Clarifications"), research.md, data-model.md,
contracts/, quickstart.md

**Tests**: Required (constitution II). Each story's tests are written first and seen failing before
its code. The revert check in `quickstart.md` section 2 proves each one fails with the behaviour
removed, using the test names below.

**Organization**: grouped by user story, in the spec's priority order. Paths are from the repository
root; `W/` stands for `packages/website/` and `A/` for `packages/website/admin/`. Tests run with
`yarn workspace @endzone/website run test <path>`: `A/server/**` runs in the `server` project
(PGlite), the rest of `A/**` in the `game` project (jsdom). Screen tests mock each Server Action
module with `vi.mock('@admin/server/actions/<name>', ...)`, as `queueScreen.test.tsx` does. Add no
comment that narrates a task or cites an FR or task ID; a comment is only for a non-obvious why.
Never start the site's dev server. Do not commit or push. Do not touch `W/components/signupForm/`,
`W/app/api/signup/`, `W/components/campaignCapture/`, `W/lib/campaign/` (the tests import it),
`W/components/privacyPolicy/`, `W/lib/siteCopy/`, `W/lib/analytics/`,
`W/components/postHogProvider/`, `supabase/migrations/`, `packages/database/src/schema/`,
`A/lib/prospects/prospectRoundSchema.ts` or `A/server/prospects/queueChanges.ts`.

## Format: `- [ ] T001 [P] [US1] description with path`

- **[P]**: can run in parallel (different files, no dependency)
- **[Story]**: the user story the task serves; Setup, Foundational and Polish tasks carry none

## Phase 1: Setup

**Purpose**: a working worktree and a green baseline before any change

- [x] T001 Confirm `.worktrees/red-127` has `node_modules`, `.env` and `.env.development.local`
      (copy from the main checkout and run `yarn install` if not), then run
      `yarn workspace @endzone/website run test admin lib/campaign lib/analytics` and record that it
      is green on `ddff87e0`.
- [ ] T002 [P] Find the running dev server with `lsof -iTCP -sTCP:LISTEN` and the folder it serves
      with `lsof -a -p <pid> -d cwd`; note the address and whether it serves this worktree (needed
      by T034). Do not start one.

---

## Phase 2: Foundational (blocks US1 and US3)

**Purpose**: the link and the copy button, which the queue card (US1) and the pipeline row (US3)
share

- [x] T003 [P] Write `A/lib/prospects/prospectLink.test.ts`: "builds the link in the agreed order"
      (`https://redzoneboss.com/?ref=quarta-pra-uma&utm_source=quarta-pra-uma&utm_medium=reddit&utm_campaign=prospeccao`
      with an explicit `baseUrl`), "carries the ref as utm_source", "uses the channel as
      utm_medium, X included", "reads back through readCampaign and signupOrigin" (imports
      `@/lib/campaign/readCampaign` and `@/lib/campaign/signupOrigin`; expects
      `{ source: ref, utmMedium: channel, utmCampaign: 'prospeccao', utmContent: null }` for every
      channel in `PROSPECT_CHANNELS`), "defaults to the site's address" (`SITE_CONFIG.url`). See it
      fail (no module).
- [x] T004 [P] Write `A/components/copyLinkButton/copyLinkButton.test.tsx`: "copies the link" (spy
      `navigator.clipboard.writeText`, expect the link and the text "Link copiado."), "shows the
      link text when asked to", "keeps the text out of sight until the clipboard refuses" (default
      props), "says so and keeps the text visible when the clipboard refuses" (rejected
      `writeText` shows "Não deu para copiar; selecione o texto e copie." and the link in a `code`
      element). See it fail.
- [x] T005 Create `A/lib/prospects/prospectLink.ts`: `PROSPECT_CAMPAIGN = 'prospeccao'` and
      `buildProspectLink(ref, channel, baseUrl = SITE_CONFIG.url)` with `URLSearchParams` in the
      key order `ref`, `utm_source`, `utm_medium`, `utm_campaign` (`contracts/prospectLink.md`).
      T003 passes.
- [x] T006 Create `A/components/copyLinkButton/types.ts` (`CopyLinkButtonProps`: `link: string`,
      `alwaysShow?: boolean`) and `A/components/copyLinkButton/copyLinkButton.tsx` (`'use client'`;
      the "Copiar link" button with the queue card's `BUTTON` classes, a `role="status"` line, the
      link in a selectable `code` with `break-all` when `alwaysShow` or after a refusal). Under 100
      lines. T004 passes.

**Checkpoint**: the two shared pieces pass their tests

---

## Phase 3: User Story 1 - The owner gets a link for an approved prospect off X (Priority: P1) 🎯 MVP

**Goal**: "Gerar link" stores a readable `ref` on an approved prospect off X and the queue card
shows the link with "Copiar link".

**Independent Test**: `assignProspectRef.test.ts` and `queueActions.test.ts` on PGlite, and
`queueScreen.test.tsx` for the card.

### Tests for User Story 1 (write first, see them fail)

- [x] T007 [P] [US1] Write `A/lib/prospects/prospectRef.test.ts` with the table of
      `contracts/prospectLink.md`: "keeps a handle that already fits", "turns an underscore into a
      hyphen", "cuts to 40 characters and drops a trailing hyphen", "pads a one-letter handle with
      the channel", "falls back to the channel when nothing is left", "adds a number when the ref
      is taken" (`-2`, then `-3`), "keeps 40 characters when the suffix is added", "never answers a
      taken or reserved-looking value"; plus a property check that every result for a sample of
      handles matches `refSchema` (`A/lib/prospects/prospectRoundSchema.ts`) and the database
      regex `^[a-z0-9-]{2,40}$`.
- [x] T008 [P] [US1] Write `A/server/prospects/assignProspectRef.test.ts` on `openServerTestDatabase`
      ({ seed: false }): "stores a ref made from the handle on an approved prospect off X",
      "keeps the ref when asked again", "gives two requests at once the same ref" (`Promise.all`,
      one stored value), "refuses a prospect that is not approved" (`new`, `qualified`,
      `declined`, `contacted`, `do_not_contact`; `ref` stays null), "refuses a prospect on X"
      (approved, `channel: 'x'`), "answers not found for an unknown id", "does not reuse a ref
      another prospect holds", "does not reuse a source the sign-ups already carry" (a sign-up with
      source `instagram`, and one with `reddit-gm`, inserted with the SQL of `pipeline.test.ts`'s
      `signUpThrough`; a prospect `instagram` off X gets `instagram-2`), "tries again when another
      prospect took the ref first" (the third argument, a reader that misses the taken ref on its
      first call), and "counts a sign-up through the link under the prospect" (insert a sign-up
      with the stored `ref`, then `listProspects` gives `signups: 1`; SC-001).
- [x] T009 [P] [US1] Extend `A/server/actions/queueActions.test.ts`: add
      `createProspectLink({ id })` to `everyAction` so "answer not found to a player and a visitor
      and change nothing" covers it and asserts `ref` stays null; add "let an admin make the link
      of an approved prospect, twice" (`approveProspect`, then `createProspectLink` twice, same
      `{ ok: true, data: { ref } }`, one stored `ref`), "refuse the link of a prospect that is not
      approved" (`not_allowed` with the card's message) and "refuse a bad id" (`invalid_input`).
- [x] T010 [P] [US1] Extend `A/screens/queueScreen/queueScreen.test.tsx`: add
      `createProspectLink` to the hoisted actions and `vi.mock`, and cases "offers to make the link
      of an approved prospect with none" (status `approved`, `ref: null`: "Gerar link" visible),
      "offers no link before the prospect is approved" (status `new` and `qualified`: no "Gerar
      link", no "Copiar link"), "shows the stored link and no Gerar link button" (status
      `approved`, `ref: 'discord-gm-games'`: the full link text and "Copiar link"), "shows the link
      at once after making it" (action resolves `{ ok: true, data: { ref: 'discord-gm-games' } }`;
      the link and "Link gerado." show), "shows the refusal" (the action's message in the status
      line), "does not touch the saved message" (`saveProspectDraft` not called and the textarea
      value unchanged).
- [x] T011 [US1] Run the four test files; see every new case fail for the right reason (missing
      modules, no button), not for a typo.

### Implementation for User Story 1

- [x] T012 [P] [US1] Create `A/lib/prospects/prospectRef.ts`: `prospectRefFromHandle(handle,
channel, taken)` as in `research.md` R1 and `contracts/prospectLink.md`; pure; under 100
      lines. T007 passes.
- [x] T013 [P] [US1] Create `A/server/prospects/isUniqueViolation.ts` (true when the error, or its
      `cause`, has Postgres code `23505`) and `A/server/prospects/readTakenRefs.ts` (`import
'server-only'`; every `partner_prospects.ref`, every distinct `newsletter_signups.source`
      through `queryRows` from `A/server/data/queryRows.ts`, `website`, and the values of
      `SHORT_LINKS` from `@/lib/campaign/shortLinks`).
- [x] T014 [US1] Create `A/server/prospects/assignProspectRef.ts`: `assignProspectRef(db, { id },
readTaken = readTakenRefs)` returning `AssignRefOutcome` as in `research.md` R3: read the
      prospect, refuse X and any status but `approved`, answer an existing `ref`, otherwise one
      `update ... set ref = :candidate where id = :id and ref is null returning ref`; re-read when
      nothing matched; on a unique violation read `taken` again and retry once. Under 150 lines.
      T008 passes.
- [x] T015 [US1] Create `A/server/actions/createProspectLink.ts` (`'use server'`, `adminAction`,
      input `z.object({ id: z.uuid() })`, `AdminRefusal('not_allowed', ...)` with the messages of
      `contracts/createProspectLink.md`, returns `{ ref }`), written like
      `A/server/actions/approveProspect.ts`. T009 passes.
- [x] T016 [P] [US1] Create `A/screens/queueScreen/components/queueCard/components/prospectLinkBlock/types.ts`
      and `.../prospectLinkBlock.tsx` (`'use client'`): renders nothing unless the prospect is
      `approved` and off X; "Gerar link" (disabled while pending) calls `createProspectLink`; on
      success keeps the `ref` in state and shows "Link gerado."; a refusal shows the action's
      message or "Não deu para gerar o link."; with a `ref`, shows `CopyLinkButton` with
      `alwaysShow` and `buildProspectLink(ref, row.channel)`.
- [x] T017 [US1] Edit `A/screens/queueScreen/components/queueCard/queueCard.tsx`: mount
      `ProspectLinkBlock` between the message buttons and the discard form, passing `row`. No other
      change; the file stays under 200 lines (`wc -l`). T010 passes.
- [x] T018 [US1] Run `yarn workspace @endzone/website run test admin/lib/prospects admin/server
admin/screens/queueScreen admin/components/copyLinkButton` and `yarn typecheck`; all green.

**Checkpoint**: User Story 1 works. Take the owner through `quickstart.md` section 3, steps 1 to 3,
in the Orca browser with a screenshot of the queue card, and ask him to confirm the block's look
before the other stories.

---

## Phase 4: User Story 2 - The panel shows the sign-ups of each prospect, of any channel (Priority: P1)

**Goal**: `Cadastros por link` lists every prospect with a `ref`, 0 included, named by its channel.

**Independent Test**: `pipeline.test.ts` (read) and `signupSourcesScreen.test.tsx` (labels).

### Tests for User Story 2 (write first, see them fail)

- [x] T019 [P] [US2] Edit `A/server/prospects/pipeline.test.ts`: update "lists each source that
      brought sign-ups, with the prospect whose link it is" to the new row shape
      (`prospectName: 'Marcus'`, `prospectChannel: 'x'` for `marcus-rovere`; `null`s for `x`); add
      "lists an off-X prospect by its name and channel" (an approved `reddit` prospect with a `ref`
      and two sign-ups), "lists a prospect whose link has no sign-up yet, with 0" (`signups: 0`,
      `lastAt: null`), "does not list an erased prospect and keeps its old sign-ups under their
      source" (`eraseProspect` through `A/server/prospects/queueChanges.ts`; the row for the old
      `ref` has the prospect fields `null`), "does not list sign-ups from website" and "orders by
      sign-ups, then source". The file stays under 300 lines; if it would not, put the new cases in
      `A/server/data/listSignupSources.test.ts`.
- [x] T020 [P] [US2] Write `A/screens/signupSourcesScreen/signupSourcesScreen.test.tsx`: "shows the
      name and the channel for a prospect off X" (`r/Football GM · Reddit`, no `@`), "keeps @handle
      for an X prospect", "shows a dash when the source has no prospect", "shows 0 and a dash for
      a prospect with no sign-up", "says so when there is nothing to list" (the empty text).
- [x] T021 [US2] Run both; see them fail.

### Implementation for User Story 2

- [x] T022 [US2] Edit `A/lib/prospects/types.ts`: `SignupSourceRow` gains `prospectName:
string | null` and `prospectChannel: ProspectChannel | null`, and `lastAt` becomes `string |
null` (`data-model.md`).
- [x] T023 [US2] Edit `A/server/data/listSignupSources.ts`: the full join of `sources` and
      `linked` of `research.md` R4, mapping `lastAt` to `null` when absent and the two new fields.
      Keep the file under 150 lines. T019 passes.
- [x] T024 [US2] Edit `A/screens/signupSourcesScreen/signupSourcesScreen.tsx`: the "Prospecto" cell
      per `contracts/signupSources.md`, using `CHANNEL_LABELS` from
      `A/lib/prospects/prospectLabels.ts`; "Último" already prints a dash for `null` through
      `formatAdminDate`. T020 passes.
- [x] T025 [US2] Run `yarn workspace @endzone/website run test admin/server admin/screens/signupSourcesScreen
app/admin/partners` and `yarn typecheck`; all green (`partnerPages.test.tsx` mocks the read
      and must stay unchanged).

**Checkpoint**: Stories 1 and 2 work together: a sign-up through a generated link shows under the
prospect's name (T008's end-to-end case and `quickstart.md` step 5).

---

## Phase 5: User Story 3 - The owner copies a link again after the prospect leaves the queue (Priority: P2)

**Goal**: the `Prospectos` row of a prospect with a `ref` has "Copiar link".

**Independent Test**: `partnersScreen.test.tsx`.

### Tests for User Story 3 (write first, see them fail)

- [x] T026 [P] [US3] Edit `A/screens/partnersScreen/partnersScreen.test.tsx`: add "copies the link
      of a prospect with a ref" (a `reddit` row with `ref`: "Copiar link" writes
      `buildProspectLink(ref, 'reddit')`, same text the queue shows), "copies the link of a
      prospect on X that has a ref" (FR-010), "offers no link without a ref" (the dash cell, no
      button) and "says so and keeps the text visible when the clipboard refuses" (US3 scenario 3).
- [x] T027 [US3] Run it; see the new cases fail.

### Implementation for User Story 3

- [x] T028 [US3] Edit `A/screens/partnersScreen/components/prospectRow/prospectRow.tsx`: in the
      "Link" cell, under the `ref` and the sign-up count, render `CopyLinkButton` with
      `buildProspectLink(row.ref, row.channel)` when `row.ref` is not null. The file stays under 200
      lines. T026 passes, and the existing cases of the file stay green.
- [x] T029 [US3] Run `yarn workspace @endzone/website run test admin/screens/partnersScreen` and
      `yarn typecheck`; green.

**Checkpoint**: all three behaviours work.

---

## Phase 6: User Story 4 - The Marketing finds the source in PostHog (Priority: P2)

**Goal**: one Portuguese document says which event carries the source, which does not and what is
pending.

**Independent Test**: review of the document against the code (T032).

- [x] T030 [P] [US4] Create `docs/marketing/SIGNUP_ATTRIBUTION.md` in Portuguese, from
      `specs/127-signup-source-links/contracts/posthogSource.md`: the link; the table for
      `$pageview`, `newsletter_signup`, `account_created` and `link_clicked`, with the properties
      `utm_source` (no `$`), `$session_entry_utm_source`, `$initial_utm_source` and `$current_url`;
      each row marked "confirmado no código" or "conferir no PostHog"; what to chart and its limit
      (visits, not sign-ups); that the sign-ups per prospect come from the panel
      `/admin/partners/links` because `newsletter_signup` carries no origin; the two PENDING OWNER
      APPROVAL points; the Marketing's check in PostHog (`quickstart.md` section 4).
- [x] T031 [P] [US4] Edit `docs/marketing/PARTNER_OUTREACH.md`, "Do aceite ao link": add a step that
      for a prospect off X the queue (`/admin/partners/queue`) makes the link with "Gerar link"
      after "Aprovar", and that the hand-made `?ref=` stays for a partner who applies on
      `/partners`; link to `SIGNUP_ATTRIBUTION.md`. Change nothing else in the file.
- [x] T032 [US4] Check the document against the code: every event and property it names exists in
      `W/lib/analytics/eventProperties.ts` or in `node_modules/posthog-js/lib/src/` (`CAMPAIGN_PARAMS`
      in `utils/event-utils.js`, `session-props.js`); `newsletter_signup` and `link_clicked` have no
      origin property; the policy lines it quotes match `W/components/privacyPolicy/privacySections.ts`.
      Record each check in the PR.

**Checkpoint**: the Marketing can say, from the document alone, which event carries the source.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T033 Revert check: run every row of `quickstart.md` section 2 (remove the behaviour, see the
      named test fail with the symptom, restore it, see it pass); fix any test that passes both
      ways. Record the failing lines for the PR's "How it was tested".
- [ ] T034 Run `quickstart.md` section 3 in the Orca browser against the local stack (steps 1 to
      8), recording pass or fail and screenshots of steps 3, 4 and 6. If the dev server does not
      serve this worktree (T002), stop and tell the owner.
- [x] T035 Full gates: `yarn workspace @endzone/website run test`, `yarn test`, `yarn typecheck`,
      `yarn lint`, `yarn prettier --check .`; all green.
- [x] T036 Measurement (constitution VI): confirm the spec's "no new event, no new chart" holds:
      `git diff --stat origin/main` shows no change under `W/lib/analytics/` or
      `W/components/postHogProvider/`, and `yarn workspace @endzone/website run test lib/analytics`
      passes (`catalogCoverage.test.ts`). `/sync-dashboards` is not needed after the merge.
- [x] T037 Diff guard (SC-003, FR-011, FR-012): `git diff --name-only origin/main` lists none of the
      paths in the "Do not touch" list above and no migration; every hunk maps to a task; `wc -l`
      shows `queueCard.tsx` under 200, services under 150, components under 200, tests under 300;
      no new comment narrates a change or cites a task, FR or ticket; every file is camelCase with
      no `index` and no barrel.
- [ ] T038 Prepare the PR text, without opening it: title `RED-127: Prospecção: atribuição de
cadastros por fonte (só o que faltar)`, body from `.github/PULL_REQUEST_TEMPLATE.md` (What
      changed, How it was tested with the revert-check lines, Migrations: none), the two PENDING
      OWNER APPROVAL points of the spec, and the PostHog check still open (`quickstart.md` section
      4). After the owner pushes, `yarn ci:local` on the pushed head posts the `local-ci` status.

---

## Dependencies & Execution Order

- **Phase 1** first. **Phase 2** (T003 to T006) blocks US1 and US3; US2 needs only T001.
- **US1** (T007 to T018): T007 to T010 in parallel, then T011; T012 and T013 in parallel; T014 needs
  T012 and T013; T015 needs T014; T016 needs T005, T006 and T015; T017 needs T016.
- **US2** (T019 to T025): independent of US1 in code (it reads what exists); T019 and T020 in
  parallel; T022 before T023 and T024.
- **US3** (T026 to T029): needs T005 and T006 only.
- **US4** (T030 to T032): independent; T032 after T030 and T031.
- **Polish** after the stories. T033 needs every test written.

US2 and US3 can proceed in parallel with US1 after Phase 2.

## Implementation Strategy

1. Setup and Foundational, then User Story 1 (the MVP), then stop for the owner's look at the card
   (checkpoint).
2. User Story 2 and User Story 3 (either order), then User Story 4.
3. Polish: revert check, full suites, the quickstart in the browser, the diff guard.

## Notes

- Never edit the form, the e-mail list, the campaign capture or the policy; the two PENDING OWNER
  APPROVAL points are documented, not built.
- No migration. If a task seems to need one, stop and ask the owner.
- Add no event. If the Marketing needs the origin on `newsletter_signup`, that is the owner's
  decision first (spec, Open Questions).
- A scope question that comes up while building is a question for the owner, not code.
