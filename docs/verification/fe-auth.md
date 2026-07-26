# `packages/frontend/src/lib/auth.tsx`

**Tipo:** CORREÇÃO DE BUG · **Status:** ✅ verificado e commitado

## Mudança

```diff
-    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
+    const sessionInit = supabase.auth.getSession().then(async ({ ... }) => {
       ...
+    });
+    void sessionInit.catch((err: unknown) => {
+      console.error('[Auth] Failed to initialize session:', err);
+      setState((prev) => ({ ...prev, isLoading: false }));
+    });
```

## Bug real

O `.then()` não tinha handler de rejeição. Se qualquer coisa dentro dele
rejeitasse — `syncUserToBackend` é a candidata mais provável — `isLoading`
ficava `true` para sempre e **o app travava na tela de loading**, sem erro
visível. Com o `.catch()`, o erro é logado e o usuário chega à tela de login.

## Teste

`src/lib/auth.test.tsx` (novo, 126 linhas) — 5 testes.
O decisivo: `stops loading when getSession() rejects`.

## Resultado

| Versão | Resultado                                                                           |
| ------ | ----------------------------------------------------------------------------------- |
| ANTIGA | ❌ `Tests 1 failed \| 4 passed (5)` — pendura 1016ms e falha em `toHaveTextContent` |
| NOVA   | ✅ `Tests 5 passed (5)`                                                             |

O teste falha na versão antiga exatamente pelo sintoma real: a tela nunca sai
do estado de loading.
