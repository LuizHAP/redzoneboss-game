# Feature Specification: Redzone Boss Account Emails With the Brand

**Linear**: RED-88 (https://linear.app/redzonegame/issue/RED-88/emails-de-conta-com-a-marca-do-redzone-boss)

**Feature Branch**: `lpansarini/red-88-emails-de-conta-com-a-marca-do-redzone-boss`

**Created**: 2026-10-23

**Status**: Draft

**Input**: User description: "Linear RED-88, filed on 2026-10-23 after the owner tested the password
recovery email through Resend: it arrived with Supabase's plain default text."

## Original Issue

**RED-88: Emails de conta com a marca do Redzone Boss**

Team RedzoneGame · no project · no milestone · label Improvement · priority High · created
2026-10-23 · scope note from the owner on 2026-10-23: build the templates with the React email
library (React Email).

> ## Contexto
>
> O SMTP do Resend está ligado na Supabase desde 23/10/2026, e o email de recuperação de senha já
> chega de `no-reply@redzoneboss.com`. Mas ele vem com o texto padrão da Supabase, sem marca. O dono
> pediu os emails com a marca antes de os convites (RED-83) saírem.
>
> ## Escopo
>
> - Modelos com a marca (wordmark, vermelho #dc2626, âmbar #fbbf24, fundo escuro do site), escritos
>   em React com o React Email do Resend (sugestão do dono, 23/10/2026). Um script gera o HTML em
>   tabelas, com CSS inline, para abrir bem no Gmail, Outlook e Apple Mail. Os emails de conta da
>   Supabase:
>   - confirmação de cadastro;
>   - recuperação de senha;
>   - troca de email;
>   - convite.
> - Assunto de cada um, e o texto em inglês como o jogo.
> - O wordmark em PNG, servido pelo site (`/brand`), porque o Gmail não mostra SVG.
> - No local, os modelos ligados no `supabase/config.toml`. No projeto real, o dono cola cada modelo
>   em Authentication → Emails → Templates.
>
> ## Pronto quando
>
> - Os quatro modelos com assunto, no repositório, ligados no local.
> - Uma prévia de cada um em imagem para o dono aprovar.
> - Depois do deploy, o email de recuperação chega com a marca.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - An account email looks like Redzone Boss (Priority: P1)

A player who signs up, asks for a new password, changes their email or gets invited receives an
email with the Redzone Boss wordmark, the site's dark look, one red button and the link spelled
out underneath.

**Independent Test**: Render each template with sample values and look at it; after the deploy,
ask for a password reset in production.

**Acceptance Scenarios**:

1. **Given** a password reset request, **When** Supabase sends the email, **Then** it reads "Reset
   your password" with the account's email, a "Choose a new password" button and the link spelled out.
2. **Given** any of the four emails, **When** it opens in an email client that blocks images,
   **Then** the wordmark's alt text reads "Redzone Boss" and the button still works.

## Requirements _(mandatory)_

- **FR-001**: The four templates (confirmation, recovery, email change, invite) MUST be React Email
  components rendered to `supabase/templates/<name>.html` by `yarn workspace @endzone/website
emails:auth`.
- **FR-002**: Each template MUST link its button and its spelled-out link to `{{ .ConfirmationURL }}`
  and show the wordmark PNG from `https://redzoneboss.com/brand/wordmark-email.png`.
- **FR-003**: `supabase/config.toml` MUST name each template and its subject; a test MUST fail when
  a committed template differs from its component's render.
- **FR-004**: The text MUST be English, as the game is, and MUST NOT use the NFL's marks.

## Success Criteria _(mandatory)_

- **SC-001**: The owner approves the four previews.
- **SC-002**: After the deploy and the paste, a production password reset arrives with the brand.

## Assumptions

- The rendered HTML is committed and left out of prettier: it is a build output pasted into the
  Supabase dashboard as is.
- The wordmark PNG only resolves once the site is deployed, so the templates are pasted after it.
