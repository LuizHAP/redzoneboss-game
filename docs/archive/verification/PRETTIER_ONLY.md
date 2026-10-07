# Grupo B — arquivos com reformatação pura do Prettier

Para os 19 arquivos abaixo foi provado que **`prettier(versão de HEAD)` é byte a byte
idêntico à versão nova**. Não existe mudança de comportamento possível, então nenhum
teste novo foi escrito: a equivalência mecânica é uma garantia mais forte que um teste.

## Como reproduzir a prova

```bash
for f in $(cat docs/verification/prettier-only.txt); do
  git show "HEAD:$f" | yarn prettier --stdin-filepath "$f" | diff -q - "$f" \
    && echo "IDÊNTICO  $f" || echo "DIVERGE   $f"
done
```

Se algum arquivo aparecer como `DIVERGE`, ele tem mudança semântica e **não pertence
a este grupo** — precisa passar pelo protocolo completo.

## Lista

### backend

- `packages/backend/src/db/schema/playerStats.ts`
- `packages/backend/src/db/schema/players.ts`
- `packages/backend/src/db/schema/seasons.ts`
- `packages/backend/src/db/schema/teams.ts`
- `packages/backend/src/db/schema/users.ts`
- `packages/backend/src/middleware/logger.ts`
- `packages/backend/src/services/playerOverallRating/config.ts`

### frontend

- `packages/frontend/electron/preload.ts`
- `packages/frontend/src/lib/onboarding.tsx`
- `packages/frontend/src/lib/tutorial/tutorialContent.ts`
- `packages/frontend/tailwind.config.ts`

### shared

- `packages/shared/src/constants/app.ts`
- `packages/shared/src/schemas/player.ts`
- `packages/shared/src/schemas/team.ts`
- `packages/shared/src/schemas/user.ts`
- `packages/shared/src/types/player.ts`
- `packages/shared/src/types/simulation.ts`
- `packages/shared/src/utils/validation.ts`
- `packages/shared/vitest.config.ts`

## Observação

`packages/shared/src/types/simulation.ts` e `types/player.ts` contêm **apenas
declarações de tipo** — são apagados na compilação e não existem em runtime.
