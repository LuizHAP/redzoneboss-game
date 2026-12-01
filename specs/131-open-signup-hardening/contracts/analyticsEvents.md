# Contract: analytics

## `auth_error_shown` (browser, `trackEvent`)

- **Properties**: `{ screen: 'login' | 'signup' | 'forgot_password' | 'reset_password'; code: string }`.
- **Code**: the `AuthErrorView.code`: a Supabase code (`invalid_credentials`, `over_request_rate_limit`,
  `captcha_failed`, …), `invite_refused`, a provider return (`cancelled`, `failed`, `no_invite`,
  `no_invite_apple`), a link error (`otp_expired`, …), `local_validation` or `unknown`. Never the email.
- **When**: once each time `AuthErrorAlert` starts showing an error (including the provider buttons'
  alert, with the screen they sit on, and the sign-in screen's `linkError`/`oauthError`).
- **Catalog**: `eventProperties.ts` (`BrowserEventProperties`), `eventCatalog.ts`
  `{ source: 'browser', description: 'An account screen showed an error, with its screen and code' }`.

## `career_limit_reached` (server, `captureServerEvent`)

- **Properties**: `{ scope: 'account' | 'game' }`; the person carries the account id, `is_admin`,
  `invited`, `team_id` as every server event.
- **When**: a non-admin pick refused by a career limit, in `chooseTeam`.
- **Catalog**: `ServerEventProperties`, `eventCatalog.ts`
  `{ source: 'server', description: 'A team pick was refused by a career limit, per account or for the whole game' }`.

## `link_clicked` (reused)

Sent by the site's game button with `link_text` "Jogar"/"Continuar", `link_url` "/play",
`link_target` "header"/"top" (`siteGameButton.md`).

## Charts ("Redzone · Aquisição", `acquisitionDashboard.ts`)

| Key                     | Name                                 | Query                                                        |
| ----------------------- | ------------------------------------ | ------------------------------------------------------------ |
| `auth_errors_by_code`   | Erros nas telas de conta, por código | trends of `auth_error_shown`, breakdown `code`, `ActionsBar` |
| `career_limit_refusals` | Carreiras barradas pelo limite       | trends of `career_limit_reached`, breakdown `scope`          |

Descriptions: "Erros mostrados no login, cadastro e troca de senha, pelo código do erro." and "Escolhas
de time recusadas pelo limite de carreiras, por conta ou do jogo todo." `catalogCoverage.test.ts` passes
with both events on a chart. After the merge, `/finish-issue` runs `/sync-dashboards`.
