# `packages/frontend/electron/main.ts`

**Tipo:** REFATORAÇÃO · **Status:** ✅ verificado e commitado

## Mudança

Quatro chamadas de `shell.openExternal()` descartavam a Promise:

```diff
-    shell.openExternal(url);            // setWindowOpenHandler
+    void shell.openExternal(url);
-      shell.openExternal(url);          // will-navigate
+      void shell.openExternal(url);
-          click: async () => {          // menu Help > Learn More
-            await shell.openExternal('https://github.com/redzone-boss/redzone-boss');
+          click: () => {
+            void shell.openExternal('https://github.com/redzone-boss/redzone-boss');
-          click: async () => {          // menu Help > Report Issue
-            await shell.openExternal('.../issues');
+          click: () => {
+            void shell.openExternal('.../issues');
```

## Teste

`electron/main.test.ts` (novo) — 7 testes.

`main.ts` não exporta nada e só age a partir de `app.whenReady()`, então os
handlers são capturados através de um mock do módulo `electron`:
`Menu.buildFromTemplate` guarda o template, e o `webContents` falso guarda o
`setWindowOpenHandler` e o listener de `will-navigate`.

Cobre: abrir `window.open` no navegador do sistema negando o popup; bloquear
navegação para host externo; permitir `localhost` e `127.0.0.1`; e os dois itens
de menu abrindo a URL certa.

## Resultado

| Versão | Resultado                           |
| ------ | ----------------------------------- |
| ANTIGA | ⚠️ `Tests 1 failed \| 6 passed (7)` |
| NOVA   | ✅ `Tests 7 passed (7)`             |

Os 6 testes de comportamento passam nas duas versões — qual URL abre e o bloqueio
da navegação são idênticos. O único que falha na versão antiga é
`returns nothing from the click handler` (`expected Promise{…} to be undefined`),
que é exatamente a conversão `async` → `void`. O Electron ignora o retorno do
`click` de um MenuItem, então isso não tinha efeito observável — é uma correção
de contrato de tipo, não de bug.

## Mudança de configuração associada

`packages/frontend/vitest.config.ts` excluía `electron` inteiro, o que também
escondia qualquer teste ao lado do código do processo principal. Passou a excluir
só `electron/dist`, e o `include` ganhou `electron/**/*.test.ts`.
