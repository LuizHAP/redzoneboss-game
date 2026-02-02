# Refatoração do Projeto - Progresso

Este documento rastreia o progresso da refatoração para:

- ✅ Componentes funcionais no frontend (já estão funcionais)
- 🔄 Backend: Converter controllers de classes para funções puras
- 🔄 Remover barrel exports (index.ts com export \*)
- 🔄 Adicionar testes unitários onde faltam
- 🔄 Garantir princípios SOLID

## Progresso dos Controllers do Backend

### ✅ Completados

1. **healthController** - Convertido para funções puras
2. **franchiseController** - Convertido para funções puras
3. **gamesController** - Convertido para funções puras
4. **onboardingController** - Convertido para funções puras
5. **ovrController** - Convertido para funções puras
6. **userProfileController** - Convertido para funções puras
7. **userTeamController** - Convertido para funções puras

### 🔄 Em Progresso

8. **gameSettingsController** (534 linhas)

### ⏳ Pendentes

9. **playerStatsController** (656 linhas)
10. **standingsController** (865 linhas)
11. **rosterController** (979 linhas)
12. **scheduleController** (2808 linhas)

## Padrão de Refatoração

### Antes (Classe com Métodos Estáticos)

```typescript
export class ExampleController {
  static getSomething = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // código...
    } catch (error) {
      next(error);
    }
  };
}
```

### Depois (Função Pura)

```typescript
/**
 * Get something
 * @route GET /api/something
 */
export async function getSomething(req: Request, res: Response): Promise<void> {
  // código (sem try/catch, erros são capturados automaticamente pelo Express)
  // throw errors diretamente, não precisa chamar next(error)
}
```

### Mudanças Principais

1. Remover a classe e usar `export function` diretamente
2. Remover `static`
3. Remover `try/catch` (Express middleware de erro captura automaticamente)
4. Remover chamadas a `next(error)`, apenas `throw` os erros
5. Remover parâmetro `next` completamente quando não for necessário
6. Atualizar imports nas rotas de `ControllerName.method` para `method`
7. Atualizar testes para usar `await expect(...).rejects.toThrow()` ao invés de verificar `next.error`

## Barrel Exports Removidos

### ✅ Backend

- `packages/backend/src/controllers/index.ts` - Removido

### ⏳ Pendentes

- `packages/frontend/src/components/index.ts`
- `packages/frontend/src/components/ui/index.ts`
- `packages/frontend/src/components/dashboard/index.ts`
- `packages/frontend/src/components/franchise/index.ts`
- `packages/frontend/src/components/roster/index.ts`
- `packages/frontend/src/components/schedule/index.ts`
- `packages/frontend/src/components/standings/index.ts`
- `packages/frontend/src/components/live-game-ui/index.ts`
- `packages/frontend/src/components/onboarding/index.ts`
- E outros barrels no projeto

## Componentes Frontend

✅ **Status**: Todos os componentes já são funcionais (não há componentes de classe)

## Testes

- Controllers refatorados mantêm seus testes existentes (atualizados)
- Novos testes precisam ser adicionados para código sem cobertura

## Próximos Passos

1. Continuar refatoração dos controllers pendentes
2. Remover barrel exports do frontend
3. Atualizar imports que usam barrels
4. Adicionar testes onde faltam
5. Garantir princípios SOLID (Single Responsibility principalmente)
