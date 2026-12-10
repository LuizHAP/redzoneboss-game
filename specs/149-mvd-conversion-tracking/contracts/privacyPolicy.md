# Contract: the privacy policy text (PENDING OWNER)

File: `packages/website/components/privacyPolicy/privacySections.ts`. The wording below is a draft in
the policy's tone. **The owner approves it in the pull request** (clarification 3); the key is set in
the real environment only after that. Nothing else in the policy changes.

`PRIVACY_UPDATED_AT` becomes `'8 de dezembro de 2026'`.

## "O que guardamos", one more item

> Quem chega pelo mamãe virei dev: o número do clique em "Visitar" na nossa ficha de lá, guardado no
> seu navegador por 30 dias. Esse número não vai para o nosso banco de dados.

## "Para que usamos", one more item

> Avisar o mamãe virei dev, só para quem chegou pela nossa ficha de lá, quando você termina de criar
> uma conta do jogo, para que ele conte o cadastro.

## "Ferramentas de análise" is left alone

## "Com quem compartilhamos", the list and one sentence added

The list gets "mamãe virei dev (aviso de cadastro)" before "PostHog e Google (análise)", and this
sentence is added at the end of the paragraph:

> Quem chega pelo mamãe virei dev tem o número do clique e o evento "cadastro" enviados a ele quando
> cria uma conta do jogo, e o site dele recebe o endereço IP e a descrição do navegador ao carregar
> o script; a quem não chegou por lá, nada é enviado. Se o seu navegador envia o sinal Global Privacy
> Control, não carregamos nada dele e apagamos o número guardado.

## "Por quanto tempo", one more item

> Número do clique do mamãe virei dev: 30 dias no seu navegador, ou até o aviso de cadastro ser
> enviado.

## Tests (`privacySectionsMvd.test.ts`)

Assert structure, not whole sentences: an item of "O que guardamos" starts with
`Quem chega pelo mamãe virei dev`, mentions `30 dias` and the database; the "Com quem compartilhamos"
paragraph names `mamãe virei dev` and `Global Privacy Control`; an item of "Para que usamos" starts
with `Avisar o mamãe virei dev`; an item of "Por quanto tempo" starts with
`Número do clique do mamãe virei dev`; `PRIVACY_UPDATED_AT` is `'8 de dezembro de 2026'`. The existing
policy tests keep passing.
