# Contract: the four account emails in Portuguese

Source: `packages/website/lib/emails/authEmails.tsx` (component `AuthEmail`). Generated files:
`supabase/templates/{name}.html` via `yarn workspace @endzone/website emails:auth`. Subjects: in the code
and in `supabase/config.toml` (`[auth.email.template.<name>] subject`), kept equal by
`authEmails.test.ts`. Go template fields (`{{ .ConfirmationURL }}`, `{{ .Email }}`, `{{ .NewEmail }}`)
stay as they are; the button and the spelled-out link both use `{{ .ConfirmationURL }}`.

## Shared (defaults of `AuthEmail`)

| Part          | Text                                                             |
| ------------- | ---------------------------------------------------------------- |
| `lang`        | `pt-BR`                                                          |
| fallback line | O botão não funcionou? Copie este link no navegador:             |
| footer        | Você recebeu este e-mail por causa de uma conta no Redzone Boss. |

The welcome email (`welcomeEmail.tsx`) passes its own values and is not changed.

## `confirmation`

- **Subject**: Confirme sua conta no Redzone Boss
- **Preview**: Um clique e sua primeira temporada começa.
- **Heading**: Confirme seu e-mail
- **Text**: Falta um passo para a sua primeira temporada. Confirme este e-mail para terminar de criar sua
  conta no Redzone Boss.
- **Button**: Confirmar e-mail
- **Note**: Abra o link neste navegador para entrar direto no jogo. Se você não criou uma conta, ignore
  este e-mail.

## `recovery`

- **Subject**: Redefina sua senha do Redzone Boss
- **Preview**: Escolha uma nova senha e volte para a beira do campo.
- **Heading**: Redefina sua senha
- **Text**: Recebemos um pedido para redefinir a senha de **{{ .Email }}**. / Escolha uma nova e volte
  para a beira do campo.
- **Button**: Escolher nova senha
- **Note**: O link funciona uma vez e expira em 1 hora. Abra o link neste navegador. Se você não pediu,
  ignore este e-mail: sua senha continua a mesma.

## `email_change`

- **Subject**: Confirme seu novo e-mail
- **Preview**: Confirme o novo e-mail da sua conta no Redzone Boss.
- **Heading**: Confirme seu novo e-mail
- **Text**: Confirme que **{{ .NewEmail }}** é o novo e-mail da sua conta no Redzone Boss, que usava
  **{{ .Email }}** até agora.
- **Button**: Confirmar novo e-mail
- **Note**: Se você não pediu essa troca, ignore este e-mail e sua conta continua com o e-mail atual.

## `invite`

- **Subject**: Você foi convidado para o Redzone Boss
- **Preview**: Sua franquia está esperando o head coach.
- **Heading**: Sua franquia está esperando
- **Text**: Você foi convidado para comandar um time no Redzone Boss, o simulador de gestão de futebol
  americano: escolha uma franquia, chame os 4th downs decisivos e leve o time até o fim da temporada. /
  Aceite o convite para criar sua conta.
- **Button**: Aceitar convite
- **Note**: Se você não esperava este convite, ignore este e-mail.

## Test (`authEmails.test.ts`)

Kept: each file equals its render; both links point to `{{ .ConfirmationURL }}`; each subject is in
`config.toml`. Added: the HTML has `lang="pt-BR"`; the plain text (`toPlainText`) contains none of the
words `the`, `your`, `you`, `if`, `this`, `email`, `password`, `account`, `confirm`, `button`
(whole-word, case-insensitive; "e-mail" is not "email"); the four subjects equal the ones above.
