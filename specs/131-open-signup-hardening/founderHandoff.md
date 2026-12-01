# Founder hand-off: open sign-up in Portuguese, protected against abuse

Everything below is the founder's to do in the production project, the Cloudflare account and the
site's Vercel project. RED-131 changed nothing there (constitution V). Each step names where it is
done and what to check after.

## REQUIRED BEFORE PUBLISHING

**Without this check, every new sign-up's confirmation link lands signed out: Supabase refuses to
send the player to an address outside the allow list and falls back to the Site URL, so the new
route that signs the player in never runs.**

In the production project, Authentication → URL Configuration → Redirect URLs must include
`https://redzoneboss.com/play/**` (or at least `https://redzoneboss.com/play/auth/confirm`). Check it,
and add it if missing, before RED-131 is published.

## Decision and limits

Three layers keep a script from filling the database (FR-001):

1. **Supabase Auth's per-IP limit** on sign-up and sign-in, set in the production panel
   (Authentication → Rate Limits). It is the outer layer: the sign-up goes from the browser straight
   to Supabase, so only Supabase sees the visitor's address. The site adds no per-IP limit of its
   own.
2. **Career limits in the game's server** (shipped in this issue, active on publish, no founder
   step): a non-admin account starts at most **5 careers in 24 hours**, and the whole game at most
   **200 careers per hour** across non-admin accounts. A refused pick writes nothing and the
   franchise screen says when to try again. Admins are never limited. The numbers live in one place,
   `packages/league/src/services/career/careerStartLimits.ts`.
3. **Cloudflare Turnstile**, wired in the sign-up, sign-in and forgot-password forms and off until
   the founder switches it on (section "CAPTCHA (order)").

Why careers, not accounts: an account costs about 6.6 KB in the public schema; a career about
0.83 MB and 2,827 rows (`abuseCost.md`). An unconfirmed account cannot sign in, so it cannot start a
career.

Values to check in the production panel (Authentication → Rate Limits), as the local
`supabase/config.toml` records them:

| Setting                                    | Value                                                 |
| ------------------------------------------ | ----------------------------------------------------- |
| Sign-ups and sign-ins per 5 minutes per IP | 30                                                    |
| Token verifications per 5 minutes per IP   | 30                                                    |
| Emails sent per hour                       | 30, and no more than the Resend plan sends in an hour |

The email cap must stay under the Resend plan's hourly and daily limits, or Supabase accepts sign-ups
whose confirmation email Resend then refuses. Check the plan in Resend → Settings → Billing.

## Account emails

The four account emails are Portuguese in the repository. Production keeps sending the old English
ones until they are pasted. For each, in Supabase: **Authentication → Emails → Templates**, choose the
template, type the subject, paste the whole file into the body (source view), save.

| Template (panel name) | Subject to type                        | File to paste                          |
| --------------------- | -------------------------------------- | -------------------------------------- |
| Confirm signup        | Confirme sua conta no Redzone Boss     | `supabase/templates/confirmation.html` |
| Reset password        | Redefina sua senha do Redzone Boss     | `supabase/templates/recovery.html`     |
| Change email address  | Confirme seu novo e-mail               | `supabase/templates/email_change.html` |
| Invite user           | Você foi convidado para o Redzone Boss | `supabase/templates/invite.html`       |

Keep `{{ .ConfirmationURL }}`, `{{ .Email }}` and `{{ .NewEmail }}` exactly as they are in the files.
After pasting, send one sign-up and one password reset to an address you read and check the
Portuguese subject and body.

## Supabase panel checks

In the production project:

- **Confirmation on**: Authentication → Sign In / Providers → Email → "Confirm email" switched on.
- **Site URL**: Authentication → URL Configuration → Site URL `https://redzoneboss.com/play`.
- **Redirect allow list (REQUIRED BEFORE PUBLISHING, see the top section)**: Authentication → URL
  Configuration → Redirect URLs includes `https://redzoneboss.com/play/**`. The new confirmation
  route `/play/auth/confirm` and the existing `/play/auth/callback` and `/play/reset-password` are
  all under it.
- **Minimum password length 6**: Authentication → Sign In / Providers → Email → Minimum password
  length. The forms check 6 before they send.
- **Per-IP limits and email cap**: the table in "Decision and limits".
- **Resend**: the plan's limits, and the sending domain's SPF and DKIM records verified in Resend →
  Domains. Not verified from the build.

## Provider flags

- In production's `/admin/flags`, check `auth_google` and `auth_apple` (and `auth_discord`). The
  button "Continuar com Google" shows on sign-in and sign-up only when its flag is on **and** the
  provider is connected in Supabase (Authentication → Sign In / Providers). A flag on without the
  provider connected shows nothing, so it never leads to a provider Supabase refuses.
- Connecting Google is the founder's: create the OAuth client in Google Cloud with the callback
  Supabase shows, paste the client id and secret into Supabase's Google provider, then switch
  `auth_google` on.

## CAPTCHA (order)

**Follow this order. Reversed, with CAPTCHA on in Supabase before the site sends a token, every
sign-up, sign-in and password reset fails.**

1. In Cloudflare → Turnstile, create a widget for `redzoneboss.com` (mode Managed). Note its site key
   and secret.
2. In the site's Vercel project, set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to the site key for Production
   and publish. Check that the sign-up, sign-in and forgot-password forms show the check above the
   button.
3. Only then, in Supabase: Authentication → Attack Protection → CAPTCHA protection on, provider
   Turnstile, paste the secret, save.
4. Approve and publish the privacy-policy line (draft below) before or with step 3.

To switch it off again: step 3 off first, then remove the key from Vercel.

## Drafts PENDING FOUNDER

Not built. For the founder (with Marketing and Comunidade) to approve; each becomes its own change.

- **Privacy policy, for CAPTCHA**: "Proteção contra abuso: ao criar a conta, entrar ou pedir uma nova
  senha, o Cloudflare Turnstile confere se quem envia o formulário é uma pessoa. Ele recebe o
  endereço IP e dados do navegador." And the sentence about the invite list ("Enquanto o jogo não
  abre ao público…") rewritten for an open game.
- **Launch text**:
  - Top section secondary button: "RECEBER NOVIDADES" instead of "ENTRAR NA LISTA".
  - FAQ "Quando o jogo será lançado?" becomes "O jogo já está aberto?" — "Sim. O Redzone Boss está
    em teste aberto: crie sua conta e jogue no navegador. O jogo ainda está sendo ajustado, e o seu
    retorno ajuda a decidir o que vem depois."
  - FAQ "O jogo vai estar em português?" — "O cadastro e a entrada já estão em português. As telas do
    jogo ainda estão em inglês e vão ganhar português."
  - FAQ "Vai ser gratuito?" — "Durante o teste aberto, jogar não custa nada. O modelo de preço depois
    do teste ainda está sendo definido."
  - Preview note: "Tela do Modo Carreira. O jogo está em teste aberto e pode mudar."

## Owner's call: the home's loading state

While the site reads whether the game is open, the header and the top section show the closed layout
(red "RECEBER NOVIDADES", red "ENTRAR NA LISTA" and "VER O JOGO") as their Suspense fallback, then swap
to the open layout (red game button, outline newsletter) once the answer arrives. On a slow
connection a visitor can see the red newsletter button for a moment before "JOGAR" takes its place.
It is left as built; showing nothing or a placeholder there instead is the owner's decision.

## Not verified

Left to the founder; nothing here was read from production:

- the production per-IP limits and email cap;
- whether CAPTCHA is already on in the panel (if it is, the forms fail until step 2 above ships);
- the Resend plan's limits and the domain's SPF/DKIM;
- the production state of `auth_google`, `auth_apple` and `auth_discord`;
- the Supabase plan (Free or Pro) and its current disk price, used in `abuseCost.md`.

After the merge, `/finish-issue` runs `/sync-dashboards` to add the two new charts ("Erros nas telas
de conta, por código" and "Carreiras barradas pelo limite") to "Redzone · Aquisição".
