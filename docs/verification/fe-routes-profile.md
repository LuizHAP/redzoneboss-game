# `packages/frontend/src/routes/profile.tsx`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

Wrappers com `void` em `onClick` de Save Profile, Replay Tutorial e Save Settings — os três eram handlers `async` em prop tipada como `void`.

## Teste

`src/routes/profile.test.tsx` — **novo**, esta página não tinha nenhum teste antes.
Cobre: carregamento do perfil, PUT de perfil (sucesso, mensagem de sucesso, erro), PUT de settings, e o replay do tutorial — incluindo que **não navega** se `resetTutorial` rejeitar.

## Resultado

| Versão | Resultado       |
| ------ | --------------- |
| ANTIGA | ✅ 7 passed (7) |
| NOVA   | ✅ 7 passed (7) |

Passa nas duas versões → mudança inerte.
