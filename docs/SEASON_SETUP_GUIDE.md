# Guia de Configuração da Temporada - Endzone Simulator

## Problema Encontrado

O botão "Play Game" estava desabilitado porque:

1. **A temporada existia** mas **não tinha jogos gerados**
2. O sistema tinha uma temporada com `status: "upcoming"` e `currentWeek: 0`
3. A API retornava `games: []` (array vazio)

## Solução Implementada

### 1. Geração do Calendário

O calendário de jogos precisa ser gerado manualmente via API. Execute este comando:

```bash
curl -X POST "http://localhost:3001/api/schedule/generate" \
  -H "Content-Type: application/json" \
  -d '{"seasonId": "SEU_SEASON_ID", "startDate": "2027-09-10"}'
```

Resposta esperada:

```json
{
  "success": true,
  "data": {
    "gamesGenerated": 256,
    "teamsScheduled": 32,
    "weeks": 17,
    "message": "Schedule generated successfully"
  }
}
```

### 2. Verificar Temporada Atual

```bash
curl "http://localhost:3001/api/seasons/current"
```

Você deve ver:

- `status: "regular"` (não "upcoming")
- `currentWeek: 1` (ou maior)

### 3. Verificar Jogos da Semana

```bash
curl "http://localhost:3001/api/schedule/week/1?seasonId=SEU_SEASON_ID"
```

Deve retornar 16 jogos na semana 1.

---

## Como Funciona Agora

### Dashboard

Após a correção, o Dashboard:

1. **Busca a temporada atual** via `/api/seasons/current`
2. **Busca o calendário do time** via `/api/schedule/team/{teamId}`
3. **Encontra o próximo jogo** (primeiro jogo com `status: "scheduled"`)
4. **Habilita o botão "Play Game"** se existir um próximo jogo

### Botão "Play Game"

- **Habilitado**: Quando existe um jogo com `status: "scheduled"` para o time
- **Desabilitado**: Quando não há jogos agendados ou a temporada não está ativa

### Fluxo de Navegação

1. Usuário clica em "Play Game" no Dashboard
2. Sistema navega para `/game/{gameId}`
3. Página de jogo carrega com simulação interativa

---

## APIs Importantes

### Criar Temporada

```bash
POST /api/schedule/season
Body: { "year": 2027 }
```

### Gerar Calendário

```bash
POST /api/schedule/generate
Body: { "seasonId": "...", "startDate": "2027-09-10" }
```

### Ver Temporada Atual

```bash
GET /api/seasons/current
```

### Ver Jogos da Semana

```bash
GET /api/schedule/week/{week}?seasonId={seasonId}
```

### Ver Calendário do Time

```bash
GET /api/schedule/team/{teamId}?seasonId={seasonId}
```

### Simular Jogo (Backend)

```bash
POST /api/schedule/game/{gameId}/simulate
```

---

## Troubleshooting

### Botão "Play Game" Desabilitado

1. **Verifique se a temporada existe e está ativa:**

   ```bash
   curl http://localhost:3001/api/seasons/current
   ```

   - `status` deve ser `"regular"` ou `"playoffs"`
   - `currentWeek` deve ser >= 1

2. **Verifique se existem jogos:**

   ```bash
   curl "http://localhost:3001/api/schedule/week/1?seasonId=SEU_SEASON_ID"
   ```

   - `games` não deve estar vazio
   - `count` deve ser > 0

3. **Se não houver jogos, gere o calendário:**

   ```bash
   curl -X POST "http://localhost:3001/api/schedule/generate" \
     -H "Content-Type: application/json" \
     -d '{"seasonId": "SEU_SEASON_ID", "startDate": "2027-09-10"}'
   ```

4. **Atualize a página** para recarregar os dados

### Erro "Module did not self-register" (better-sqlite3)

Execute:

```bash
yarn rebuild better-sqlite3
```

---

## Resumo das Alterações

### Arquivos Modificados

1. **`packages/frontend/src/routes/dashboard.tsx`**
   - Adicionado estado `nextGame` para armazenar o próximo jogo
   - Adicionada busca automática do calendário do time
   - Implementada função `handlePlayGame()` que navega para `/game/{gameId}`
   - Implementada função `handleViewStandings()` para navegação
   - Passado `onPlayGame` e `onViewStandings` para `QuickActions`

2. **Calendário Gerado via API**
   - 256 jogos criados (16 jogos x 16 semanas)
   - Status da temporada atualizado para "regular"
   - currentWeek atualizado para 1

---

## Próximos Passos

1. **Recarregar a página do Dashboard**
2. **O botão "Play Game" deve estar habilitado**
3. **Clicar no botão deve navegar para a simulação do jogo**

Se ainda tiver problemas, verifique o console do navegador para logs de debug.
