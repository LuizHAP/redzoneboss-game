# Contract: privacy policy text (FR-039)

**Status: PENDING OWNER APPROVAL.** `packages/website/components/privacyPolicy/privacySections.ts`
is the founder's text. The wording below is a draft in Portuguese for the owner to confirm or
change before the merge. It is applied to the file in its own commit, so the owner reads the exact
diff, and the pull request body carries the same marker. The marker is never a comment in the
source. It builds on RED-132's group wording, which the file already carries (or which the same
merge adds, whichever lands first; the two items are written to read together).

## Where each line goes

**"O que guardamos"**, a new item after "Grupos de amigos":

> Ligas com amigos: o clube que você assume, se marcou "pronto" na semana aberta, o horário-limite da
> liga e o fuso do dono, e como cada semana fechou (por todos prontos, pelo prazo ou pelo dono) e
> quais clubes a IA jogou. Os jogos da liga ficam no campeonato compartilhado da liga.

**"Para que usamos"**, one new item:

> Mostrar o seu nome de usuário, o seu clube, se você está pronto e os resultados da liga aos membros
> das ligas em que você entrar. O seu email nunca aparece.

**"Por quanto tempo"**, one new item:

> Ligas com amigos: até você sair da liga ou ser removido dela; o campeonato da liga é apagado quando
> o último técnico sai.

## Proposed date

`PRIVACY_UPDATED_AT` is set to the day the owner approves the wording.

## What the test asserts

`privacySections.test.ts` asserts that the policy's text tells that the username, the club and the
results are shown to the members of the leagues the player joins, that the email never is, and that
the league's championship is deleted when the last human leaves. It fails on the policy as it is
today.

## Not in this draft

The league events (`league_*`) are usage statistics of the kind the policy already lists ("as partes
do jogo usadas"), sent with the account's identifier and never the email; the owner confirms that
reading, as RED-132 and spec 130 asked for theirs.
