# Test Verification no GSD

## O que foi adicionado

Adicionei suporte a verificação automática de testes no fluxo do GSD (Get Shit Done). Agora toda vez que você executar um plano via GSD, o sistema vai:

1. **Verificar se novos códigos têm testes** - Bloqueia commits se código novo não tiver teste
2. **Rodar a suite de testes** - Executa `npm test` após cada task
3. **Verificar se todos passam** - Não permite commit se houver falhas
4. **Checar coverage** (opcional) - Avisa se coverage estiver abaixo do threshold

## Configuração

Foi adicionado ao `.planning/config.json`:

```json
{
  "testing": {
    "require_tests": true,
    "test_command": "npm run test",
    "fail_on_error": true,
    "coverage_threshold": 60
  }
}
```

### Opções de configuração

| Opção                | Valor atual      | Descrição                          |
| -------------------- | ---------------- | ---------------------------------- |
| `require_tests`      | `true`           | Exige testes para todo código novo |
| `test_command`       | `"npm run test"` | Comando para rodar os testes       |
| `fail_on_error`      | `true`           | Para execução se testes falharem   |
| `coverage_threshold` | `60`             | Coverage mínimo (opcional)         |

## Como funciona

### Durante a execução de um plano

Após cada task completar (antes do commit):

1. **Detecta arquivos modificados** - Verifica quais arquivos foram criados/modificados
2. **Procura testes correspondentes** - Busca arquivos `.test.ts`, `.spec.ts`, `__tests__/`, etc.
3. **Se não tiver teste:**
   - Pergunta se você quer criar os testes agora
   - Opções: Criar | Commit mesmo assim | Skip task
4. **Roda a suite de testes** - Executa `npm run test`
5. **Se falhar:**
   - Mostra quais testes falharam
   - Opções: Fixar | Commit mesmo assim | Skip task
6. **Se passar:** ✅ Continua para o commit

### Exemplo de output

**Quando falta teste:**

```
⚠️  Tests Required for New Code

Task: Create user service

The following files are missing tests:
- src/services/UserService.ts → src/services/UserService.test.ts

Options:
1. Create tests now - Write tests before committing
2. Commit anyway - Document in SUMMARY.md (not recommended)
3. Skip task - Mark as incomplete
```

**Quando testes falham:**

```
❌ Test Verification Failed

Task: Implement user registration

Failed tests:
● User registration › should reject invalid email
  Expected: false
  Received: true

  at src/__tests__/auth.test.ts:45:32

Options:
1. Fix tests - Return to implementation and fix failing tests
2. Commit anyway - Document failures in SUMMARY.md (not recommended)
3. Skip task - Mark as incomplete
```

## Arquivos modificados

### No projeto (`.planning/config.json`)

- ✅ Adicionado configuração `testing`
- ✅ Ativado `require_tests: true`
- ✅ Definido comando `npm run test`
- ✅ Threshold de 60% de coverage

### No GSD (`~/.claude/get-shit-done/`)

- ✅ Criado `references/test-verification.md` - Documentação completa
- ✅ Modificado `workflows/execute-plan.md` - Adicionada seção `<test_verification>`
- ✅ Atualizado `references/planning-config.md` - Adicionada seção `<testing_behavior>`

## Casos de uso

| Configuração                                | Ideal para                             |
| ------------------------------------------- | -------------------------------------- |
| `require_tests: true, fail_on_error: true`  | **Seu caso atual** - Garante qualidade |
| `require_tests: true, fail_on_error: false` | Refatoração de legado                  |
| `require_tests: false`                      | Prototipagem rápida                    |

## Próximos passos

1. **Testar a configuração** - Rode um plano GSD e veja se funciona
2. **Ajustar comando se necessário** - Se usar outro comando de teste
3. **Considerar coverage** - O threshold de 60% pode ser ajustado

## Desativar se necessário

Se quiser desativar temporariamente:

```json
{
  "testing": {
    "require_tests": false
  }
}
```

## Referências

- Documentação completa: `~/.claude/get-shit-done/references/test-verification.md`
- Configuração: `.planning/config.json`
- Workflow modificado: `~/.claude/get-shit-done/workflows/execute-plan.md`

---

**Data:** 2026-02-05
**Autor:** Claude Code
**Versão GSD:** Verificar em `~/.claude/get-shit-done/VERSION`
