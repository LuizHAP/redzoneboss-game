# Contract: the account screens' Portuguese dictionary

`packages/website/game/lib/accountCopy/accountCopyPtBr.ts` and `authErrorCopyPtBr.ts`, typed by
`AccountCopy` (`data-model.md`). Words marked (board) are the artboards' and stay as drawn; the rest are
this plan's proposal for the owner to read in the browser check. Every visible text, placeholder,
`aria-label`, `alt` and `title` on the four account screens and the provider buttons comes from here,
except the allow list `Redzone Boss`, `Google`, `Apple`, `Discord`.

## Common

| Key                       | Text                                                   |
| ------------------------- | ------------------------------------------------------ |
| `common.emailLabel`       | E-mail (board)                                         |
| `common.emailPlaceholder` | voce@exemplo.com (board)                               |
| `common.backHome`         | Voltar ao início (board)                               |
| `common.unavailableTitle` | Entrada indisponível                                   |
| `common.unavailableBody`  | A entrada no jogo não está configurada neste ambiente. |

## Sign-in (`/play/login`)

| Key                         | Text                                                          |
| --------------------------- | ------------------------------------------------------------- |
| `login.title`               | Bem-vindo de volta (board)                                    |
| `login.description`         | Entre na sua conta do Redzone Boss (board)                    |
| `login.passwordLabel`       | Senha (board)                                                 |
| `login.passwordPlaceholder` | Digite sua senha (board)                                      |
| `login.forgotLink`          | Esqueceu a senha? (board)                                     |
| `login.submit`              | Entrar (board)                                                |
| `login.submitting`          | Entrando...                                                   |
| `login.noAccount`           | Não tem uma conta? (board)                                    |
| `login.signupLink`          | Cadastre-se (board)                                           |
| `login.emailConfirmed`      | E-mail confirmado. Entre com seu e-mail e senha para começar. |

## Sign-up (`/play/signup`)

| Key                          | Text                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `signup.title`               | Criar conta (board)                                                                                                   |
| `signup.description`         | Entre no Redzone Boss e comece sua franquia (board)                                                                   |
| `signup.passwordLabel`       | Senha (board)                                                                                                         |
| `signup.passwordPlaceholder` | Pelo menos 6 caracteres (board)                                                                                       |
| `signup.confirmLabel`        | Confirmar senha (board)                                                                                               |
| `signup.confirmPlaceholder`  | Confirme sua senha (board)                                                                                            |
| `signup.submit`              | Criar conta (board)                                                                                                   |
| `signup.submitting`          | Criando conta...                                                                                                      |
| `signup.success`             | Se o e-mail puder ser usado, enviamos um link de confirmação. Abra o link neste navegador para entrar direto no jogo. |
| `signup.haveAccount`         | Já tem uma conta? (board)                                                                                             |
| `signup.loginLink`           | Entre (board)                                                                                                         |

## Forgot password (`/play/forgot-password`)

| Key                          | Text                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `forgotPassword.title`       | Esqueci a senha (board)                                                                                               |
| `forgotPassword.description` | Enviaremos um link por e-mail para você escolher uma nova (board)                                                     |
| `forgotPassword.submit`      | Enviar link (board)                                                                                                   |
| `forgotPassword.submitting`  | Enviando...                                                                                                           |
| `forgotPassword.sent`        | Se houver uma conta com esse e-mail, o link para escolher uma nova senha está a caminho. Abra o link neste navegador. |
| `forgotPassword.backToLogin` | Voltar para entrar (board)                                                                                            |

## New password (`/play/reset-password`)

| Key                                                 | Text                                                              |
| --------------------------------------------------- | ----------------------------------------------------------------- |
| `resetPassword.title`                               | Escolha uma nova senha                                            |
| `resetPassword.description`                         | Você vai entrar com ela daqui em diante                           |
| `resetPassword.newPasswordLabel`                    | Nova senha                                                        |
| `resetPassword.confirmLabel`                        | Confirmar senha                                                   |
| `resetPassword.submit`                              | Salvar senha                                                      |
| `resetPassword.submitting`                          | Salvando...                                                       |
| `resetPassword.expiredLink`                         | Este link expirou ou foi aberto em outro navegador. Peça um novo. |
| `resetPassword.newLink`                             | Enviar um novo link                                               |
| `resetPassword.opening` (aria-label of the spinner) | Abrindo seu link                                                  |

## Provider buttons

| Key                 | Text                  |
| ------------------- | --------------------- |
| `providers.google`  | Continuar com Google  |
| `providers.apple`   | Continuar com Apple   |
| `providers.discord` | Continuar com Discord |
| `providers.divider` | ou                    |

## Errors

### Local checks (`errors.local`, event code `local_validation`)

| Key                 | Text                                         |
| ------------------- | -------------------------------------------- |
| `emailRequired`     | Informe seu e-mail.                          |
| `passwordRequired`  | Informe sua senha.                           |
| `passwordTooShort`  | A senha precisa ter pelo menos 6 caracteres. |
| `passwordsDiffer`   | As senhas não são iguais.                    |
| `captchaIncomplete` | Confirme que você não é um robô. (board)     |

### Supabase codes (`errors.byCode`, event code = the Supabase code)

| Code                         | Text                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------ |
| `invalid_credentials`        | E-mail ou senha incorretos. (board)                                                        |
| `email_not_confirmed`        | Confirme seu e-mail antes de entrar: abra o link que enviamos para a sua caixa de entrada. |
| `user_banned`                | Esta conta está bloqueada.                                                                 |
| `weak_password`              | Essa senha é fraca. Use pelo menos 6 caracteres e misture letras e números.                |
| `email_address_invalid`      | Esse e-mail não é válido. Confira e tente de novo.                                         |
| `email_exists`               | Já existe uma conta com esse e-mail. Entre ou peça uma nova senha.                         |
| `signup_disabled`            | Os cadastros estão fechados no momento.                                                    |
| `email_provider_disabled`    | A entrada com e-mail está desligada no momento.                                            |
| `provider_disabled`          | Essa forma de entrar está desligada no momento. Use seu e-mail e senha.                    |
| `over_request_rate_limit`    | Muitas tentativas seguidas. Espere alguns minutos e tente de novo.                         |
| `over_email_send_rate_limit` | Enviamos muitos e-mails agora há pouco. Espere alguns minutos e tente de novo.             |
| `captcha_failed`             | Confirme que você não é um robô. (board)                                                   |
| `same_password`              | A nova senha precisa ser diferente da atual.                                               |
| `session_not_found`          | Sua sessão expirou. Peça um novo link e tente de novo.                                     |
| `session_expired`            | Sua sessão expirou. Peça um novo link e tente de novo.                                     |
| `validation_failed`          | Confira o e-mail e a senha e tente de novo.                                                |
| `otp_expired`                | Este link expirou ou já foi usado. Entre com seu e-mail e senha ou peça um novo link.      |
| `flow_state_expired`         | Este link expirou ou já foi usado. Entre com seu e-mail e senha ou peça um novo link.      |
| `bad_code_verifier`          | Este link foi aberto em outro navegador. Entre com seu e-mail e senha.                     |

`email_exists` is listed for completeness: with confirmation on, Supabase answers a repeated sign-up
as a success, and the sign-up screen shows the neutral success text.

### Invite refusal and provider returns

| Key / code                         | Text                                                                                                                                                               |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `inviteRefused` (`invite_refused`) | Este e-mail ainda não tem convite para o Redzone Boss. Cadastre-se com o e-mail que recebeu o convite.                                                             |
| `providerReturn.no_invite`         | Este e-mail ainda não tem convite para o Redzone Boss. Cadastre-se com o e-mail que recebeu o convite.                                                             |
| `providerReturn.no_invite_apple`   | A Apple compartilhou um endereço privado, que não tem convite. Entre de novo e escolha Compartilhar meu e-mail, ou cadastre-se com o e-mail que recebeu o convite. |
| `providerReturn.cancelled`         | A entrada foi cancelada. Tente de novo ou entre com seu e-mail e senha.                                                                                            |
| `providerReturn.failed`            | A entrada não foi concluída. Tente de novo.                                                                                                                        |
| `general` (`unknown`)              | Não foi possível concluir agora. Tente de novo em instantes.                                                                                                       |

## Mapping rules (`authErrorText`)

1. `error` has a string `code` in `byCode` → that text, `code` as is.
2. `code === 'unexpected_failure'` and the message is exactly "Database error saving new user" →
   `inviteRefused`, code `invite_refused`.
3. Anything else (no `code`, an unknown code, `AuthRetryableFetchError`, a thrown `Error`, `null`
   message) → `general`, code `unknown`.

Supabase's `message` is never returned as text.
