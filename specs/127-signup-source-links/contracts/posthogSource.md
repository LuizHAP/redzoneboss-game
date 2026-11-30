# Contract: what carries the source in PostHog

The content of `docs/marketing/SIGNUP_ATTRIBUTION.md` (written in Portuguese there). "Confirmed in
code" means read in this repository or in `posthog-js` 1.320.0 under `node_modules`. "Check in
PostHog" means it cannot be seen from a developer machine (constitution V) and the owner or the
Marketing confirms it in Redzone's project.

## The link

`https://redzoneboss.com/?ref=<ref>&utm_source=<ref>&utm_medium=<channel>&utm_campaign=prospeccao`

`ref` is a prospect's key. `utm_source` repeats it because PostHog reads `utm_*`, not `ref`.

## Events

| Event / property                                                      | Sent by                                                  | Carries the source?                                                                                                                                                | Status                                                |
| --------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `$pageview`, `$current_url`                                           | browser, `PostHogPageView` (`postHogProvider.tsx`)       | Yes: the whole address, `?ref=` and `utm_*` included                                                                                                               | Confirmed in code                                     |
| `$pageview`, `utm_source`, `utm_medium`, `utm_campaign`               | posthog-js, added to every event from the page's address | Yes, the link's values (the prospect's `ref`, its channel, `prospeccao`)                                                                                           | Confirmed in code; check in PostHog                   |
| `$pageview`, `$session_entry_utm_source` (and `_medium`, `_campaign`) | posthog-js, the page that opened the PostHog session     | Yes, the first page's values for the whole session                                                                                                                 | Confirmed in code (RED-130 uses it); check in PostHog |
| person `$initial_utm_source`                                          | posthog-js, set once when the visitor is identified      | Yes for people who have an account; none for a visitor who never signs up                                                                                          | Confirmed in code                                     |
| `newsletter_signup`                                                   | browser, `signupForm.tsx`                                | **No.** It sends `email`, `name`, `language`, `timestamp`                                                                                                          | Confirmed in code                                     |
| `account_created`                                                     | server, `countNewAccount`                                | `utm_source` (the `ref` when the link has one), `utm_medium`, `utm_campaign`, `referrer_domain`, only while `ACCOUNT_ORIGIN_ENABLED` is on (RED-130; it ships off) | Confirmed in code; off today                          |
| `link_clicked`                                                        | browser                                                  | **No.** `from_page`, `to_page`, `link_url`, `link_target`, `link_text`                                                                                             | Confirmed in code                                     |

`ref` is not a PostHog campaign parameter (`CAMPAIGN_PARAMS` of `posthog-js` has no `ref`, and the
init's `custom_campaign_params` is empty). Only `$current_url` carries it.

Wrong name to avoid: `$utm_source`. The event property is `utm_source`, with no `$`.

## What to chart, and its limit

- Visits per prospect: `$pageview`, broken down by `utm_source` (or `$session_entry_utm_source` for
  the session's first page), filtered by `utm_campaign = prospeccao`. This counts visits, not
  sign-ups.
- Sign-ups per prospect: not in PostHog. The panel `Cadastros por link`
  (`/admin/partners/links`) counts them from the database, because `newsletter_signup` carries no
  origin.
- Accounts per source, once RED-130's switch is on: `account_created` broken down by `utm_source`
  (`accounts_by_stored_source` in `retentionFunnelDashboard.ts`).

## PENDING OWNER APPROVAL (not built, not changed)

1. **The origin in the browser's `newsletter_signup`.** Adding `source`, `utm_medium` and
   `utm_campaign` edits `signupForm.tsx` and sends the origin to PostHog, which the policy does not
   say. One property set in `eventProperties.ts`, one call and one chart would do it, after the
   owner's approval and the policy wording.
2. **Policy wording** for three points the policy does not cover: the data of prospects the owner
   found (`partner_prospects`, RED-123's gap), the origin sent to PostHog, and how long a sign-up's
   origin is kept after the person leaves the list.

The policy (`privacySections.ts`, "Atualizada em 25 de outubro de 2026") already names the origin of
a sign-up, its purpose ("Saber de onde vêm os cadastros, para medir parceiros e campanhas") and its
base (consent, LGPD art. 7, I). The panel only reads and counts what is stored, so it needs no change.

## Checks before the document is final

1. Each event and property named above exists in `eventProperties.ts` or in `posthog-js`'s source.
2. Each "No" is true: `newsletter_signup` and `link_clicked` have no origin property in
   `eventProperties.ts`.
3. The owner or the Marketing opens PostHog's activity after one visit through a generated link and
   confirms `utm_source` and `$session_entry_utm_source` on the `$pageview`.
