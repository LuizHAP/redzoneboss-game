# Contract: privacy policy text (FR-026)

**Status: PENDING OWNER APPROVAL.** `packages/website/components/privacyPolicy/privacySections.ts`
is the founder's text. The wording below is a draft in Portuguese for the owner to confirm or
change before the merge. It is applied to the file in its own commit (task T127) so the owner
reads the exact diff, and the pull request body carries the same marker. The marker is never a
comment in the source.

The current policy does not mention the public coach ranking or any other place where a username
is shown to other players; this draft covers only what this issue adds.

## Where each line goes

**"O que guardamos"**, a new item after "Contas do jogo":

> Grupos de amigos: o nome do grupo, o código do convite, quem criou o grupo, quem entrou e quando,
> e as tentativas de código errado (a sua conta e a hora, nunca o código digitado), que apagamos
> depois de 7 dias.

**"Para que usamos"**, two new items:

> Mostrar o seu nome de usuário, o seu time e os seus pontos aos membros dos grupos em que você
> entrar. O seu email nunca aparece.

> Limitar as tentativas de código para entrar em grupos.

**"Por quanto tempo"**, a new item:

> Grupos de amigos: até você sair do grupo ou ser removido dele; o grupo acaba quando o último
> membro sai.

## Proposed date

`PRIVACY_UPDATED_AT` is set to the day the owner approves the wording.

## What the test asserts

`privacySections.test.ts` asserts that the policy's text tells that the username, the team and the
points are shown to the members of the groups the player joins, that the email never is, and that
the attempts keep the account and the time and not the code. It fails on the policy as it is today.

## Not in this draft

The invite link's origin (`utm_*`) is covered by the account-origin wording of spec
`130-retention-funnel-events`, which stays pending while `ACCOUNT_ORIGIN_ENABLED` is `false`; this
issue adds nothing to it. The `group_*` events are usage statistics of the kind the policy already
lists ("as partes do jogo usadas"), sent with the account's identifier and never the email; the
owner confirms that reading, as spec 130 asked for its events.
