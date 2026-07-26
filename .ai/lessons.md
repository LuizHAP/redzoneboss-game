# Lições

## Um lint "verde" pode não estar rodando nada (2026-07-25)

**Sintoma:** 1532 warnings e 0 erros, com `no-floating-promises`/`no-misused-promises`/
`await-thenable` configuradas como `error`.

**Causa:** `tsconfig.base.json` estava em `parserOptions.project`. Base config não tem
`include`, então casa com todo o repo e vence os tsconfigs reais. Sem `paths`/`jsx`/`DOM`,
o typescript-eslint degrada tipos para `any` — o que gera falso positivo em massa e torna
as regras type-aware silenciosamente inertes.

**Regra para mim:** ao ver muitos `strict-boolean-expressions` do tipo "Unexpected any value
in conditional" mas poucos `no-explicit-any`, desconfiar da resolução de tipos ANTES de
"corrigir" o código. Verificar pegando um arquivo cujo tipo é obviamente conhecido
(ex.: `msg.includes(...)` onde `msg: string`) e conferir se ele é acusado.

**Regra para mim (2):** conferir se existe mais de um `eslint.config.*` no repo. Cada um cria
um base path próprio, e globs relativos à raiz não casam a partir do workspace — regras podem
valer só quando alguém linta de dentro do pacote, nunca no comando que o CI executa.

## Não medir esforço em cima de baseline não validada (2026-07-25)

Quase parti para "corrigir" 1527 warnings. 1082 eram falso positivo. Antes de estimar volume
de correção, validar que a ferramenta está medindo a coisa certa — uma amostra de 1 arquivo
teria revelado o problema.
