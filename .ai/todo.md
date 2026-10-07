# Plano: zerar warnings do ESLint e ativar --max-warnings 0

## Contexto (causa raiz)

`parserOptions.project` incluía `./tsconfig.base.json`, um base config **sem `include`**.
Ele casava com todo `.ts`/`.tsx` do repo e vencia os tsconfigs reais, sem `paths`/`jsx`/
`lib:DOM`/`moduleResolution`. Resultado: typescript-eslint degradava todo tipo para `any`,
gerando ~1082 falsos positivos e deixando `no-floating-promises`, `no-misused-promises` e
`await-thenable` (todas configuradas como `error`) **completamente inertes**.

Havia ainda um segundo config paralelo por workspace (`packages/*/eslint.config.js`), que
criava um segundo base path — os globs relativos à raiz não casavam, e as regras de
`react-hooks`/`jsx-a11y` só rodavam quando alguém lintava de dentro de `packages/frontend`,
nunca no `npm run lint` da raiz que o CI executa.

## Fase 1 — CONCLUÍDA

- [x] 1. Remover `tsconfig.base.json` do `project`
- [x] 2. Criar `tsconfig.eslint.json` cobrindo os 19 arquivos órfãos (configs, electron, tests/)
- [x] 3. 0 parse errors; baseline re-medida
- [x] 4. Corrigir os 139 erros reais:
     - 78 `await-thenable` — `await` em chamadas síncronas do driver de banco da época (`.run()`/`.all()`)
     - 30 `no-floating-promises` — `void` em fire-and-forget + `.catch()` no init do Supabase
     - 31 `no-misused-promises` — handlers async em props que esperam `void`;
       `stadiums.ts` era o único router sem `asyncHandler` (bug real, coberto por teste)
- [x] 5. Corrigir os 5 `no-explicit-any` e promover a regra para `error`
- [x] 6. Consolidar num único `eslint.config.mjs` (3 configs de workspace removidos)
- [x] 7. Ratchet por regra em `eslint-legacy-debt.json` + `--max-warnings 0` nos scripts
- [x] 8. Corrigir teste flaky `nflScreenDrawLogic.test.ts` (RNG não-seedado, ~3%/run)

## Fase 2 — burn-down do débito legado

`eslint-legacy-debt.json` lista, por regra, os arquivos dispensados. Arquivo novo ou renomeado
não está na lista, então o ratchet segura código novo. Limpar um arquivo = apagar a entrada.

**Prioridade alta — defeitos reais de React, não estilo:**

- [ ] `react-hooks/rules-of-hooks` (3 arquivos, 4 ocorrências) — hooks chamados
      condicionalmente / fora de componente. Pode causar bug de runtime.
- [ ] `react-hooks/set-state-in-effect` (6 arquivos, 8) — renders em cascata
- [ ] `react-hooks/refs` (1 arquivo)
- [ ] `react-hooks/static-components` (2 arquivos, 7)

**Prioridade média:**

- [ ] `react-hooks/exhaustive-deps` (6 arquivos, 8)
- [ ] `jsx-a11y/click-events-have-key-events` (4) + `no-static-element-interactions` (4) + `heading-has-content` (2)

**Volume — fazer por pacote, com testes entre cada:**

- [ ] `@typescript-eslint/strict-boolean-expressions` (117 arquivos, 823 ocorrências).
      Composição: 439 nullable string, 217 `any` em condicional, 71 nullable number,
      41 nullable boolean, 26 "boolean required", 18 objeto sempre-true, 2 nullish
      sempre-false. Os 217 `any` vêm de respostas de `fetch`/`.json()` sem tipo — tipar as
      respostas da API resolve esse bloco e é o de maior valor.
