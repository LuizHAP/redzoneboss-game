# Contract: privacy policy text (FR-025)

**Status: PENDING OWNER APPROVAL.** `packages/website/components/privacyPolicy/privacySections.ts` is
the founder's text. The wording below is a draft in Portuguese for the owner to confirm or change
before the merge. It is applied to the file in its own commit (task T091) so the owner reads the exact
diff, and the pull request body carries the same marker. The marker is never a comment in the source.

The current policy does not mention a place where one player's text or username is shown to other
players; this draft covers only what this issue adds. RED-132 (PR #143) adds its own lines about
friends groups in the same three lists; this draft sits in other positions of them (plan, "Merge
order with RED-132").

## Where each line goes

**"O que guardamos"**, a new last item, after "Entrada com Google, Apple ou Discord":

> Mural de ideias: o título e a descrição que você escrever, se você escolheu mostrar o nome de
> usuário ou ser anônimo, a data, a sua conta, o motivo de uma recusa e os votos que você der. O seu
> email nunca aparece no mural.

**"Para que usamos"**, two new items, before "Entender como o site é usado, com as ferramentas de
análise.":

> Mostrar no mural de ideias, aos jogadores do jogo, o título e a descrição das ideias aprovadas, com
> o seu nome de usuário só se você escolher mostrá-lo, e o número de votos de cada ideia.

> Permitir que a administração do jogo veja o seu nome de usuário em toda ideia que você enviar, mesmo
> as anônimas, para moderar e conter abuso, e limitar o envio a 3 ideias a cada 7 dias.

**"Por quanto tempo"**, a new item, after "Dados das ferramentas de análise: pelos prazos de cada
ferramenta.":

> Mural de ideias: as ideias e os votos ficam até você pedir a remoção da conta ou da ideia; uma ideia
> recusada fica guardada com o motivo, visível só para você e para a administração.

## What the draft says on purpose

- An approved idea is **public to the players of the game** (signed in), not to the public web: the
  page needs a session and is not indexed.
- The username shows **only if the author chooses**, and the choice cannot be undone once the idea is
  sent (spec Assumptions); the privacy text says the author can ask for removal of the idea.
- The admin sees the username of an anonymous author (spec Assumptions, FR-015). This is a disclosure
  the author should not discover later, so the draft states it.
- The email never appears on the page, to other players or to the admin screen.

## Proposed date

`PRIVACY_UPDATED_AT` is set to the day the owner approves the wording. After a rebase on RED-132, keep
the later of the two dates.

## What the test asserts

`components/privacyPolicy/privacySectionsIdeas.test.ts` (a file of its own, so it does not collide
with RED-132's `privacySections.test.ts`) asserts that the policy's text tells that an idea's text is
shown to the game's players, that the username shows only if chosen, that the administration sees the
username of an anonymous author, that the email is never shown, that votes are stored with the
account, and that an idea waits for approval. It fails on the policy as it is today.

## Not in this draft

The `idea_*` and `ideas_viewed` events are usage statistics of the kind the policy already lists ("as
partes do jogo usadas"), sent with the account's identifier and never the email, the title or the
description; the owner confirms that reading, as spec `130-retention-funnel-events` asked for its
events.
