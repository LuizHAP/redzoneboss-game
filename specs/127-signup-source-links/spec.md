# Feature Specification: Sign-up Source Links for Prospects Off X

**Linear**: RED-127 (https://linear.app/redzonegame/issue/RED-127/prospeccao-atribuicao-de-cadastros-por-fonte-so-o-que-faltar)

**Feature Branch**: `lpansarini/red-127-prospeccao-atribuicao-de-cadastros-por`

**Created**: 2026-11-30

**Status**: Draft

**Input**: User description: "RED-127: Prospecção: atribuição de cadastros por fonte (só o que faltar). Generate the `ref`/UTM link for approved prospects off X in the weekly queue panel (RED-126), reusing the existing `ref`; check whether the current consent covers keeping the sign-up's origin and quote the policy text; document the events and properties so the Marketing builds PostHog panels. The panel must show sign-ups per prospect of any channel. No change to the form, the e-mail list or the policy without the founder's explicit approval."

**Player notes**: none

## Original Issue

**Prospecção: atribuição de cadastros por fonte (só o que faltar)**

Project: Fundação técnica · Labels: Feature · Milestone: none · Comments: none.

> ## Contexto
>
> Já existe atribuição: `newsletter_signups` guarda `source` e `utm_*`, e `/admin` mostra cadastros por fonte ligados ao `ref` do prospecto (`listSignupSources`). Esta issue cobre só o que faltar para os canais fora do X.
>
> ## Escopo
>
> - Gerar o link com `ref`/UTM para prospectos aprovados fora do X, no painel (RED-126), reaproveitando o `ref` existente.
> - Conferir se o consentimento atual cobre guardar a origem do cadastro (levantar o texto da política).
> - Documentar eventos e propriedades para o Marketing montar os painéis no PostHog.
>
> ## Pronto quando
>
> - O painel mostra os cadastros por prospecto de qualquer canal.
> - Nenhuma mudança no formulário, na lista de e-mails nem na política sem aprovação explícita do fundador.
>
> ## Riscos
>
> - Qualquer mudança no formulário ou na política exige aprovação do fundador antes de implementar.
>
> ## Dependências
>
> RED-123, RED-126

## Clarifications

### Session 2026-11-30

Decided while writing the spec, with the most conservative reading. The owner confirms or changes
each one.

- Q: When does a prospect get its `ref`? → A: On demand. The queue card of an approved prospect off
  X with no `ref` shows a "Gerar link" button; a prospect that has one shows its link at once.
  Nothing is assigned at approval, so a prospect that is never approved never gets a link, and the
  prospects already approved by RED-126 are covered too (FR-001, FR-002).
- Q: What does the link carry? → A: `ref`, plus `utm_source` (the same value), `utm_medium` (the
  prospect's channel) and `utm_campaign=prospeccao`. The sign-up keeps `ref` as `source`
  (`signupOrigin` makes `ref` win over `utm_source`) and the two other values in their own columns.
  `utm_source` is there so PostHog's own campaign properties show the prospect with no code change
  (FR-003, Measurement).
- Q: Does an X prospect get a generated `ref`? → A: No. The Grok bot's flow and the owner's hand-made
  links stay as they are (RED-123, RED-126). An X prospect that already has a `ref` shows it with
  a copy button, like any other (FR-010).
- Q: Does the current consent cover keeping the origin of a waiting-list sign-up? → A: Yes for the
  panel's report, no change needed. The policy lists the origin and its use (Consent check). Three
  neighbouring things are not covered and are marked PENDING OWNER APPROVAL, not built (FR-013).
- Q: Should the panel also list a prospect whose link has no sign-up yet? → A: Yes, with 0. An
  owner who sent a link needs to see that nothing came from it (FR-006).

### Session 2026-11-30 (owner's delegation, before the plan)

The owner delegated routine decisions; each open question took its proposed default.

- Q: Is a readable `ref` made from the prospect's handle acceptable? → A: Yes. The handle is kept
  after an erase request anyway (RED-123) and the owner's hand-made refs are readable
  (`quarta-pra-uma`). An opaque code would make the panel's source column unreadable (FR-002).
- Q: Add the origin (`source`, `utm_medium`, `utm_campaign`) to the browser's `newsletter_signup`
  event? → A: No change in this issue. It edits `signupForm.tsx` and sends the origin to PostHog,
  which the policy does not mention. Kept as PENDING OWNER APPROVAL under Open Questions.
- Q: Draft a policy change for the three uncovered points? → A: No change here. Kept as PENDING
  OWNER APPROVAL under Open Questions; the document of FR-014 lists the three points (FR-012,
  FR-013).
- Q: Does the issue need a new artboard? → A: No. It only adds a link block, a button and a changed
  column to admin screens that already have artboards (Design source).
- Q: What are the PostHog property names? → A: Checked in `posthog-js` 1.320.0, the version the
  site uses: a page's UTM is the event property `utm_source` (no `$`), the entry of the PostHog
  session is `$session_entry_utm_source` and the person's first one is `$initial_utm_source`.
  `ref` is not a PostHog campaign parameter, which is why the link repeats it as `utm_source`. The
  Measurement table is corrected to match; what cannot be seen locally is listed in the plan.

## Design source

Canvas "Redzone Boss Admin" (https://claude.ai/artifact/8RHuzoLMwmMsGKMcNoQbkz). No new artboard is
needed: the issue only adds data and buttons to admin screens that already have artboards, the
queue card (`Fila semanal`), the pipeline row (`Prospectos`) and the `Cadastros por link` table
(artboards of RED-123 to RED-126). The new link block, "Gerar link" and "Copiar link" reuse the
existing buttons, spacing and colours of those screens, and the table gains no column. No player
sees any of it: every screen here is behind `requireAdmin`.

## What already works, and what is missing

Read on `origin/main` (`ddff87e0`) in this worktree.

**Already works (not rebuilt):**

- `newsletter_signups` stores `source` and `utm_medium`, `utm_campaign`, `utm_content`
  (`app/api/signup/route.ts` through `lib/campaign/signupOrigin.ts`: `source = ref ?? utm_source ??
'website'`). The partner form does the same (`lib/partners/savePartnerApplication.ts`).
- `components/campaignCapture/campaignCapture.tsx` (mounted in `app/(site)/layout.tsx`) reads `ref`
  and `utm_*` from the address with `lib/campaign/readCampaign.ts` (`ref` lowercased, `[a-z0-9-]{2,40}`,
  each UTM at most 100 characters) and keeps them in the tab for the form.
- `partner_prospects.ref` exists, is unique and checked by `partner_prospects_ref_format`
  (`^[a-z0-9-]{2,40}$`).
- `admin/server/data/listProspects.ts` counts, for each prospect of any channel, the sign-ups whose
  `source` equals its `ref`, and the Prospectos table shows the `ref` and the count
  (`prospectRow.tsx`). `listProspects` and `pipeline.test.ts` cover it.
- `admin/server/data/listSignupSources.ts` and `signupSourcesScreen.tsx` (tab `Cadastros por link`,
  `app/admin/partners/links/page.tsx`) list each source with its sign-ups and last date, joined to
  the prospect by `ref`.
- `admin/server/prospects/queueChanges.ts` erases a prospect's `ref` with its personal data.

**Missing (this issue):**

1. Nothing assigns a `ref` to a prospect off X. A `ref` comes only from a hand edit in Supabase or
   from an X round (`prospectRoundSchema.ts` sets `ref: null` for every other channel, and the
   queue card shows no link). So `listProspects` counts nothing for them.
2. `Cadastros por link` prints the prospect as `@<handle>` for every channel, which is wrong for an
   off-X prospect (the handle is a slug such as `reddit-r-football-gm`), and it hides a prospect
   with a link and no sign-up.
3. The link is not shown or copyable anywhere, so the owner builds it by hand
   (`docs/marketing/PARTNER_OUTREACH.md`, "Do aceite ao link").
4. No document tells the Marketing which PostHog events and properties carry the source
   (Measurement).

## Consent check

The policy is `packages/website/components/privacyPolicy/privacySections.ts`, "Atualizada em
25 de outubro de 2026". The wording that matters:

- "O que guardamos", Lista de novidades: "nome, email, idioma do navegador, endereço IP, descrição
  do navegador (user agent), a origem do cadastro (o parceiro ou a campanha do link pelo qual você
  chegou) e a data."
- "Para que usamos": "Saber de onde vêm os cadastros, para medir parceiros e campanhas."
- "Base legal": "A lista de novidades e o contato com parceiros dependem do seu consentimento
  (LGPD, art. 7º, I)."
- "Por quanto tempo": "Lista de novidades: até você pedir para sair ou até a lista acabar."
- The form's own line (`lib/siteCopy/siteCopyPtBr.ts`, `suLegal`): "Ao se cadastrar, você concorda
  em receber emails sobre o projeto." followed by the link "Política de privacidade" to `/privacy`
  (`components/signupForm/signupForm.tsx`).

**Finding.** Storing the origin of a waiting-list sign-up, and counting it per partner or campaign
in the panel, is named in the policy, with its purpose and its legal basis, and the form links to
it. A prospect's `ref` identifies the channel that brought the person, not the person. This issue
reads and counts what is already stored, so it needs no change to the form, the list or the policy.

**Not covered** (each is PENDING OWNER APPROVAL; nothing below is built or changed here):

- **Prospect data.** `partner_prospects` holds a prospect's name, link, evidence and messages
  (RED-123). The policy's "Programa de parceiros" line covers people who apply on `/partners`,
  not prospects the owner found. This is RED-123's gap, noted here because the link ties a
  prospect to sign-ups.
- **The origin in PostHog.** The "Ferramentas de análise" paragraph says what PostHog counts in the
  site and the game; it does not say that the origin of a sign-up or an account is sent. The
  browser's `newsletter_signup` event carries no origin today (Measurement), and RED-130's account
  origin ships switched off (`lib/campaign/accountOriginSwitch.ts`, `ACCOUNT_ORIGIN_ENABLED =
false`) for this reason.
- **Retention.** Nothing says how long a sign-up's origin is kept once the person has left the
  list.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - The owner gets a link for an approved prospect off X (Priority: P1)

In the queue, the owner approves a Reddit community, presses "Gerar link", and copies the link to
paste in the message he sends by hand.

**Why this priority**: without a `ref` nothing connects a sign-up to an off-X prospect. This is the
first item of the issue.

**Independent Test**: a database test approves an off-X prospect, calls the action twice and
reads `partner_prospects.ref`; a component test checks the button, the shown link and the copy.

**Acceptance Scenarios**:

1. **Given** an approved prospect off X with no `ref`, **When** the owner presses "Gerar link",
   **Then** a `ref` made from its handle is stored and the card shows
   `https://redzoneboss.com/?ref=<ref>&utm_source=<ref>&utm_medium=<channel>&utm_campaign=prospeccao`
   with a "Copiar link" button.
2. **Given** an approved prospect that already has a `ref`, **When** the card opens, **Then** it
   shows the link made from that `ref`, no "Gerar link" button, and the `ref` never changes.
3. **Given** the owner presses "Gerar link" twice (or two admins do), **Then** one `ref` is stored
   and both get the same link.
4. **Given** a prospect that is `new`, `qualified`, `declined` or `do_not_contact`, **When** its
   card is open, **Then** there is no "Gerar link" button and the action refuses it.
5. **Given** a player or a visitor calls the action, **Then** it answers "not found" and nothing
   changes (as every admin action does).

---

### User Story 2 - The panel shows the sign-ups of each prospect, of any channel (Priority: P1)

The owner opens `Cadastros por link` and sees, per prospect, its name and channel, how many people
signed up through its link and the last date, including prospects with no sign-up yet.

**Why this priority**: it is the issue's "Pronto quando". The data is already counted; the screen
cannot read it for the off-X channels.

**Independent Test**: extend `pipeline.test.ts` with an off-X prospect and read
`listSignupSources`; extend the screen test for the labels.

**Acceptance Scenarios**:

1. **Given** sign-ups with `source` equal to an off-X prospect's `ref`, **When** the tab opens,
   **Then** the row shows the prospect's name and channel (not `@handle`) and the count.
2. **Given** an X prospect with a `ref`, **Then** its row still shows `@handle`.
3. **Given** a prospect with a `ref` and no sign-up, **Then** its row shows 0 and no date.
4. **Given** a source with no prospect (`x`, `instagram`, a campaign), **Then** it shows as today,
   with "—" for the prospect.
5. **Given** a prospect erased on request (`ref` cleared, status `do_not_contact`), **Then** it is
   not listed and its old sign-ups show under their source with "—", with no name.
6. **Given** sign-ups from `website` (no link), **Then** they are not listed, as today.

---

### User Story 3 - The owner copies a link again after the prospect leaves the queue (Priority: P2)

A contacted prospect no longer shows in the queue. In `Prospectos`, a prospect with a `ref` shows
"Copiar link" next to its `ref` and sign-up count.

**Why this priority**: the follow-up message needs the same link, and the queue lists only `new`,
`qualified` and `approved`. It is P2 because the owner can rebuild it from the `ref` shown there.

**Independent Test**: a component test of `prospectRow.tsx` with and without a `ref`.

**Acceptance Scenarios**:

1. **Given** a prospect of any channel with a `ref`, **When** the row shows, **Then** "Copiar link"
   copies the same link the queue shows.
2. **Given** a prospect with no `ref`, **Then** no button appears.
3. **Given** the browser refuses the clipboard, **Then** the row says so and keeps the text
   visible, as the queue's "Copiar mensagem" does.

---

### User Story 4 - The Marketing finds the source in PostHog (Priority: P2)

A short document in `docs/marketing/` tells the Marketing which events and properties carry the
source, which do not, and how to chart them.

**Why this priority**: the issue asks for it, but it changes no behaviour.

**Independent Test**: review of the document against the code (each event and property named in it
exists in `eventProperties.ts` or is a PostHog property of the same name, and each "not available"
is true).

**Acceptance Scenarios**:

1. **Given** the document, **When** the Marketing reads it, **Then** it states for each of
   `$pageview`, `newsletter_signup`, `account_created` and `link_clicked` whether it carries the
   source and in which property (Measurement).
2. **Given** the document, **Then** it says that the sign-ups per prospect come from the panel, not
   PostHog, and why.
3. **Given** the document, **Then** it names what is PENDING OWNER APPROVAL.

---

### Edge Cases

- The handle is longer than 40 characters, or has `_`: the `ref` takes `_` as `-`, is cut to 40 and
  loses a trailing `-`.
- Two handles give the same `ref`, or it collides with a `ref` set by hand (`marcus-rovere`), or
  with a source that sign-ups already carry (`x`, `instagram`, a campaign) so the new prospect
  would inherit its count: the new one gets `-2`, `-3`, and so on, keeping 40 characters at most.
  The unique constraint is the last guard; a lost race retries once.
- The derived `ref` has fewer than 2 characters (a one-letter handle): it is padded with the
  channel (`reddit-a`).
- A prospect is discarded or erased after its link was sent: sign-ups keep counting under the
  source. Erase clears the `ref`, so the row loses its prospect and its name (FR-007).
- A `ref` whose sign-ups exist cannot be changed by this issue; there is no edit.
- The link opens the site's home (`SITE_CONFIG.url`), where the campaign is captured. `/play` and
  `/ranking` do not capture it (RED-130 Findings), so the link never points there.
- A visitor who removes the parameters, or who opens the link in another browser than the one that
  signs up, is counted as `website`. Accepted, as for every partner link today.
- The `ref` is readable in the address the prospect's audience sees (Clarifications, 2026-11-30).

## Requirements _(mandatory)_

### Functional Requirements

**Link in the queue**

- **FR-001**: A Server Action `createProspectLink`, behind `adminAction`, MUST store a `ref` on an
  approved prospect off X that has none, and MUST leave an existing `ref` untouched. It MUST
  refuse any other status, an X prospect and an unknown id.
- **FR-002**: The `ref` MUST be made from the prospect's handle by one pure function: `_` becomes
  `-`, at most 40 characters, no trailing `-`, at least 2 characters (padded with the channel),
  unique among stored refs and among the sources the sign-ups already carry (`-2`, `-3` on a
  collision; `website`, `x` and `instagram` are never made). It MUST satisfy `refSchema` and the
  `partner_prospects_ref_format` check.
- **FR-003**: One pure function MUST build the link: `SITE_CONFIG.url` + `/` +
  `?ref=<ref>&utm_source=<ref>&utm_medium=<channel>&utm_campaign=prospeccao`. Reading it back with
  `readCampaign` and `signupOrigin` MUST give `source = <ref>`, `utmMedium = <channel>`,
  `utmCampaign = prospeccao`.
- **FR-004**: The queue card (`queueCard.tsx`) MUST show, for an approved prospect off X, the link
  and "Copiar link" when it has a `ref`, or "Gerar link" when it has none. The card stays under the
  file size limits (split a sub-component if needed).
- **FR-005**: Nothing here sends a message or inserts the link into the saved message `dm`. The
  owner pastes it. No code path posts anything (RED-126 rule stays).

**Panel**

- **FR-006**: `listSignupSources` MUST also return each prospect that has a `ref` and is not
  `do_not_contact`, with 0 sign-ups when none, and MUST return the prospect's name and channel with
  the existing fields. Order: sign-ups, then source.
- **FR-007**: `signupSourcesScreen.tsx` MUST show `@handle` for an X prospect, the name and the
  channel for any other, and "—" when the source has no prospect. A source whose prospect was erased
  MUST show no name.
- **FR-008**: Existing rows (sources with no prospect, X prospects) MUST keep their values.

**Pipeline**

- **FR-009**: The `ref` cell of `prospectRow.tsx` MUST get "Copiar link" when a `ref` exists.
- **FR-010**: It applies to every channel, X included. No `ref` is generated for X.

**Limits**

- **FR-011**: The form (`components/signupForm`), the waiting-list route and storage, the campaign
  capture, `readCampaign` and the `newsletter_signups` table MUST NOT change. No migration is
  needed: `ref` and the sign-up columns exist.
- **FR-012**: `privacySections.ts`, the privacy page and the form's copy MUST NOT change.
- **FR-013**: The three uncovered points of the Consent check MUST be listed in the document of
  FR-014 and in the final PR text as PENDING OWNER APPROVAL.

**Documentation**

- **FR-014**: `docs/marketing/SIGNUP_ATTRIBUTION.md` (Portuguese, like the other marketing files)
  MUST state the source of each PostHog event as in Measurement and how to read a prospect's
  sign-ups. `docs/marketing/PARTNER_OUTREACH.md`, "Do aceite ao link", MUST say that the panel
  makes the link for a prospect off X.

**Tests**

- **FR-015**: Each requirement MUST have a test that fails without it (constitution II): the `ref`
  function (length, `_`, collision, padding, constraint), the link function (round trip through
  `readCampaign` and `signupOrigin`), `createProspectLink` (approved only, twice, X refused, player
  and visitor change nothing), `listSignupSources` with an off-X prospect, a prospect with no
  sign-up and an erased one, and the three screens' components.

### Key Entities

- **Prospect link**: the `ref` of a prospect and the address built from it. Stored as `ref` only;
  the address is computed.
- **Sign-up source**: `newsletter_signups.source`, equal to the `ref` of the link the person came
  through. A prospect's sign-ups are the rows whose `source` equals its `ref`.

## Measurement _(mandatory)_

No new event and no new dashboard chart. The sign-ups per prospect already live in the database,
and the panel reads them (FR-006), as RED-126 decided for the other internal queue actions. The
Marketing's PostHog panels use the events that exist; the document of FR-014 records what each
carries (verified in code on 2026-11-30):

| Event / property             | Where                      | Carries the source?                                                                                                                                                                                                   |
| ---------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `$pageview` (`$current_url`) | browser, `PostHogPageView` | Yes: the full address, `?ref=` and `utm_*` included. posthog-js also adds the event properties `utm_source`, `utm_medium`, `utm_campaign` and the session's `$session_entry_utm_source` (and `_medium`, `_campaign`). |
| `newsletter_signup`          | browser, `signupForm.tsx`  | No. It sends `email`, `name`, `language`, `timestamp` only.                                                                                                                                                           |
| `account_created`            | server                     | `utm_source` (the `ref` when the link has one), `utm_medium`, `utm_campaign`, `referrer_domain`, but only once `ACCOUNT_ORIGIN_ENABLED` is on (RED-130).                                                              |
| `link_clicked`               | browser                    | No (`from_page`, `to_page`, `link_url`, `link_target`, `link_text`).                                                                                                                                                  |

Because the link of FR-003 carries `utm_source=<ref>`, a PostHog chart can break `$pageview` by the
prospect with `utm_source` or `$session_entry_utm_source`, with no change to the catalog. A
visitor counts there, not a sign-up. The sign-up count per prospect is the panel's.

- **Catalog and dashboards**: unchanged. `catalogCoverage.test.ts` still passes; `/sync-dashboards`
  is not needed after the merge.
- **If the owner approves** adding `source`, `utm_medium` and `utm_campaign` to `newsletter_signup`
  (Open Questions, first item), the change is one property set in `eventProperties.ts`, one call in
  `signupForm.tsx` and one chart on the acquisition dashboard, "Cadastros na lista por fonte". It
  ships as a separate change after the approval.
- No event carries an email or a name of a prospect.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: For an approved prospect off X, the owner reaches a copied, working link in at most
  two clicks from the queue, and a person who signs up through it appears under that prospect's
  name in `Cadastros por link`, proved by a database test.
- **SC-002**: `Cadastros por link` lists every prospect with a `ref`, of every channel, with its
  count, 0 included, and no off-X prospect appears as `@handle`.
- **SC-003**: The form, the e-mail list and the policy files are unchanged in the diff.
- **SC-004**: The Marketing can say, from the document alone, which PostHog event carries the
  source and which does not.
- **SC-005**: The full suites of the touched workspaces, `yarn typecheck` and `yarn lint` pass.

## Assumptions

- RED-123 and RED-126 are on `main` (they are, `specs/123-prospect-channels`,
  `specs/126-weekly-queue`). The `ref` column and its check need no migration.
- The owner sends the links by hand; there is no sending and no tracking of clicks, only of
  sign-ups.
- `SITE_CONFIG.url` (`NEXT_PUBLIC_SITE_URL`, default `https://redzoneboss.com`) is the address the
  link uses.
- The admin tabs are Portuguese, like RED-126: "Gerar link", "Copiar link".
- Policy and form wording for the three uncovered points is drafted only if the owner asks, and
  stays PENDING OWNER APPROVAL.
- RED-130 keeps the account's origin in its own switch. This issue does not store the origin twice:
  it only reads `newsletter_signups` and the `ref` already on the prospect.

## Open Questions

No question blocks the plan. Two points stay for the owner and nothing here builds them:

- **PENDING OWNER APPROVAL: the origin in the browser's `newsletter_signup` event.** Adding
  `source`, `utm_medium` and `utm_campaign` would let PostHog chart waiting-list sign-ups by
  prospect. It edits the form component, `signupForm.tsx`, and sends the origin to PostHog, which
  the policy does not mention. Default: not in this issue, together with the policy wording that
  would cover it.
- **PENDING OWNER APPROVAL: policy wording for the three uncovered points** (prospects' data, the
  origin in PostHog, retention). Default: no change here; the owner decides whether to ask for a
  draft.
