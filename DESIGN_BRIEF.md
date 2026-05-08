# Endzone Simulator — Design Brief

> Documento de contexto para passar ao Claude (ou a qualquer designer/IA) pedir designs de UI.
> Foco: **o que é o produto, quem usa, quais telas existem, qual o estilo visual**.
> Não é doc técnico — é um briefing.

---

## 1. O Produto em 30 segundos

**Endzone Simulator** é um jogo de **simulação de gestão de futebol americano (NFL)**, estilo _Football Manager_ / _OOTP Baseball_, mas focado em NFL e com uma vibe de **broadcast esportivo dramático** (transmissão de TV).

O jogador é o **General Manager + Head Coach** de uma franquia: monta elenco, define esquema tático, e durante os jogos toma decisões em tempo real (chama jogadas, faz substituições, gerencia tempo) enquanto a partida é simulada jogada a jogada.

Plataforma: **Electron desktop app** (Mac/Windows/Linux), também roda no navegador (Vite + React).
Modo: **single-player** (offline / local).

---

## 2. Tom & Personalidade

| Atributo             | Direção                                                                                      |
| -------------------- | -------------------------------------------------------------------------------------------- |
| **Vibe geral**       | Broadcast da NFL na TV americana — Sunday Night Football, Fox NFL, ESPN — mas em formato app |
| **Energia**          | Intensa, dramática, alta densidade de informação, mas **legível**                            |
| **Personalidade**    | Tático e cerebral (você é um GM), não arcade                                                 |
| **Inspirações**      | NFL.com, ESPN App, Madden NFL Franchise mode, Football Manager, OOTP, DraftKings             |
| **Anti-inspirações** | Apps fofos / pastel / "consumer SaaS genérico" tipo Linear/Notion — não cabe aqui            |

**Palavras-chave estéticas:** _stadium lights, scoreboard, red zone, broadcast graphics, tactical, dark mode primeiro_.

---

## 3. Sistema Visual Atual

### Tech base

- **shadcn/ui** (estilo `new-york`) + **Radix UI** + **Tailwind CSS**
- **Lucide React** para ícones
- **CSS variables** com `hsl()` (suporta dark mode via `class`)
- Fonte: system font stack (San Francisco / Segoe UI / Roboto)

### Paleta da marca ("Redzone")

```
--redzone-primary:  #dc2626   (vermelho — endzone)
--redzone-secondary:#fbbf24   (amarelo — yardage line / destaque)
--redzone-dark:     #1a0a0a   (background escuro)
--redzone-darker:   #0f0505   (background mais escuro)
--redzone-darkest:  #7f1d1d   (vermelho profundo)
```

### Sinais semânticos

- **AFC**: vermelho (`#dc3545`)
- **NFC**: azul (`#007bff`)
- **Cores do time**: cada franquia tem `primaryColor` + `secondaryColor` próprios — **a UI deve respeitar e usar essas cores dinamicamente** em headers, badges, CTAs principais (não trocar a marca do time).

### Border radius

`--radius: 0.5rem` (cantos suaves, mas não muito arredondados — vibe esportiva, não fofa).

### Dark mode

**É o modo padrão.** Light mode existe mas é secundário. Todo design novo deve ser pensado **dark-first**.

---

## 4. Personas

### 1. O GM Estrategista (primário)

- Adulto 25–45, fã de NFL, joga Madden Franchise, OOTP, FM
- Quer **profundidade tática**: salary cap, depth chart, draft, trades
- Lê stats. Quer ver tabelas, splits, rankings, gráficos
- Não tem medo de UI densa, **odeia UI infantilizada**

### 2. O Coach de Domingo (secundário)

- Casual, joga 1–2 jogos por semana
- Foco no **modo "live game"**: chamar jogadas, ver replay
- Quer drama e energia, não planilha
- Precisa de UI **clara e rápida** durante o jogo (não pode ler texto miúdo no calor da partida)

---

## 5. Mapa das Telas (rotas existentes)

```
/login                 — Login (Supabase auth)
/signup                — Cadastro
/franchise             — Seleção / criação de franquia (escolher um dos 32 times NFL)
/dashboard             — Hub central do GM (depois de escolher franquia)
/roster                — Elenco + depth chart + análise de jogadores
/schedule              — Calendário da temporada + playoffs bracket
/standings             — Classificação (divisões, conferências, rankings)
/game/$gameId          — Jogo ao vivo (a tela mais importante e mais complexa)
/profile               — Perfil do usuário
/help                  — Ajuda / tutorial
/about                 — Sobre
```

---

## 6. Telas-Chave em Detalhe

### 6.1 `/franchise` — Seleção de Franquia

**O que é:** O usuário escolhe qual dos **32 times NFL** vai gerenciar.
**Componentes:** `TeamCard`, `FranchiseFilters`, `TeamDetailsModal`.
**O que mostrar:** logo, cidade, nome, conferência (AFC/NFC), divisão, cores do time, estádio, recorde histórico, OVR do elenco.
**Vibe:** _card grid_ tipo seletor de personagem em jogo — visual, colorido (cores de cada time), filtravel por conferência/divisão.

### 6.2 `/dashboard` — Hub do GM

**O que é:** Tela inicial após escolher franquia. **A "home" do jogador.**
**Layout atual:** grid 3 colunas com cards.
**Cards existentes:**

- **QuickActions** — botões grandes: _Play Next Game_, _View Schedule_, _Manage Roster_, _View Standings_
- **FranchiseOverview** — logo do time, cidade, estádio, contagem de elenco
- **SeasonProgress** — semana atual, vitórias/derrotas, posição na divisão
- **SalaryCapStatus** — barra de cap usado / disponível
- **RosterSummary** — resumo do elenco por posição

**Header dramático:** gradiente com as cores do time, logo grande, badge AFC/NFC, badge de divisão.

**Pedido pro design:** modernizar o dashboard para sentir como **app de transmissão da NFL** — não como dashboard genérico de SaaS. Pensar em "centro de comando" mais que "home".

### 6.3 `/roster` — Elenco

**O que é:** Lista completa de jogadores do time + análises.
**Componentes:** `PlayerCard`, `PlayerDetailsModal`, `RosterFilters`, `OVRBreakdown`, `DepthChartAnalysis`, `MatchupAnalysis`, `DevelopmentProjection`.
**Atributos por jogador:** posição, número, idade, OVR (1–100), salário, anos de contrato, atributos específicos da posição (QB tem accuracy/arm strength/awareness, RB tem speed/vision/etc).
**Posições NFL:** QB, RB, FB, WR, TE, OL (LT/LG/C/RG/RT), DL (DE/DT), LB (OLB/MLB), DB (CB/S), K, P.

**Pedido pro design:** tabela densa estilo Fantasy Football + cards visuais quando o usuário clica num jogador. Heatmap de atributos. Comparação visual de matchup.

### 6.4 `/schedule` — Calendário

**Componentes:** `ScheduleView`, `WeekSelector`, `GameCard`, `PlayoffBracket`.
**Mostrar:** 18 semanas de regular season + playoffs (Wild Card → Divisional → Conference → Super Bowl).
**Por jogo:** logos dos dois times, dia/hora, estádio, status (`scheduled` | `in_progress` | `completed`), score se já jogou.

### 6.5 `/standings` — Classificação

**Componentes:** `DivisionStandings`, `LeagueRankings`, `TeamStatistics`, `TeamComparison`, `GameRecords`, `PlayerPerformance`.
**Mostrar:** 8 divisões (4 AFC + 4 NFC), tabela ESPN-style com W-L-T, PCT, PF, PA, DIFF, DIV record, CONF record, STREAK.

### 6.6 `/game/$gameId` — JOGO AO VIVO ⚡ (a tela mais importante)

**O que é:** O usuário assiste à simulação jogada a jogada e toma decisões em tempo real.
**Esta é a tela que mais precisa de design forte e dramático.**

**Componentes existentes:**

- `LiveGameBroadcast` — wrapper geral
- `ScoreDisplay` — placar grande estilo NFL Scoreboard
- `FieldVisualization` — campo de futebol americano com posição da bola, yardage, down & distance
- `PlayByPlayCommentary` — feed cronológico das jogadas ("Mahomes para 12 yards completos pra Kelce…")
- `TacticalPrompts` — momentos onde o usuário decide (chamar jogada, escolher 4th down: punt/go/field goal, gerenciar timeout)
- `PlayerStatsPanel` — stats acumuladas dos jogadores em tempo real
- `CoinTossModal` — moeda no início
- `KickoffModal` — kickoff
- `PauseModal` — pausa
- `WeekScoreboard` — outros jogos da semana rolando ao fundo (estilo NFL RedZone)

**Estados do jogo:** `pregame`, `playing`, `halftime`, `final`.
**Velocidades de simulação:** `instant` | `fast` | `normal` | `detailed`.

**Pedido pro design:**

- **Scoreboard estilo NFL** no topo (placar grande, quarter, clock, down & distance, possessão)
- **Visualização do campo** (vista de cima, 100 yards, endzones coloridas com cores dos times, bola na posição certa)
- **Play-by-play feed** (lateral, scrollável, com ícones por tipo de jogada: pass, run, sack, TD, interception, fumble, FG, punt)
- **Tactical prompts** que aparecem como **modais dramáticos** quando é decisão do coach (4th down, 2-point conversion, etc) — energia de "decisão crítica"
- **Cores dos dois times** dividindo a tela visualmente
- Possibilidade de **modo "watch only"** (deixa simular sozinho, vibe de assistir TV) vs **"coach mode"** (pausa em cada decisão tática)

---

## 7. Componentes Compartilhados

### Já existem (shadcn/ui base)

Alert, Badge, Button, Card, Checkbox, Dialog, Input, Label, Progress, Select, Tabs.

### Provavelmente vão precisar

- **Tooltip** — onboarding contextual já existe (`ContextualTooltip`)
- **Tabs** — usadas em roster (atributos / contrato / histórico / projeção)
- **Drawer / Sheet** — para detalhes de jogador sem sair da tela
- **Combobox / Command** — busca de jogador, busca de time
- **Toast** — notificações (jogo terminou, lesão, trade oferecida)
- **Skeleton** — loading states (várias telas fazem fetch async)
- **DataTable** — standings, stats, roster precisam de tabelas ordenáveis
- **Charts** — gráficos de OVR ao longo da carreira, splits ofensivos/defensivos (paleta `--chart-1` a `--chart-5` já existe)
- **Avatar** — foto/inicial do jogador
- **HoverCard** — preview rápido de jogador no roster

---

## 8. Onboarding & Tutorial

Existem componentes (`WelcomeModal`, `TutorialOverlay`, `TutorialTooltip`, `QuickStartGuide`, `HelpMenu`, `ContextualTooltip`) — atualmente desabilitados. **Não é prioridade no redesign**, mas é bom saber que existem para não quebrar.

---

## 9. Estados a Cobrir em Cada Tela

Para cada design, considerar:

1. **Loading** (skeleton, não spinner solto centralizado)
2. **Empty** (ex: "Nenhuma temporada iniciada — começar?")
3. **Error** (ex: backend offline)
4. **Success / populated** (estado normal)
5. **Mobile / narrow** (mínimo: tablet 768px — é desktop-first, mas responsivo até tablet)

---

## 10. Restrições Técnicas que Afetam o Design

- **Stack fixo:** React + Tailwind + shadcn/ui + Radix + Lucide. **Não** sugerir Material UI, Chakra, Ant Design, etc.
- **Cores dinâmicas dos times:** o design não pode hardcodar cores em headers/badges principais — tem que aceitar `primaryColor` e `secondaryColor` da franquia via prop/CSS var.
- **Dark mode primeiro.** Light mode existe mas é fallback.
- **Densidade alta é OK.** Esse é um jogo de simulação — usuários querem dado, não whitespace.
- **Acessibilidade básica:** componentes Radix já dão a base (foco, ARIA, teclado). Manter.

---

## 11. Como Pedir Designs ao Claude

Sugestão de prompt depois de colar este briefing:

> "Considerando o briefing acima, desenhe a tela `/game/$gameId` em modo **playing** (jogo em andamento, segundo quarter, 3rd & 7 na linha de 35 jardas do time da casa). Quero ver: scoreboard estilo NFL no topo, visualização do campo no centro, play-by-play à direita, painel de stats abaixo. Use as cores dos times Kansas City Chiefs (vermelho/amarelo) vs San Francisco 49ers (vermelho/dourado). Output em React + Tailwind + shadcn/ui."

Ou para uma tela específica:

> "Redesenhe o `/dashboard` para parecer com um centro de comando da NFL (Sunday Night Football war room) — não com um SaaS dashboard genérico. Mantenha os 5 cards (QuickActions, FranchiseOverview, SeasonProgress, SalaryCapStatus, RosterSummary) mas reorganize a hierarquia visual: o `Play Next Game` deve ser o CTA dominante, com countdown pro próximo jogo. Output em React + Tailwind + shadcn/ui, usando as cores do time como variáveis."

---

## 12. Resumo: O Que Você Quer Dele

✅ Designs de telas em **React + Tailwind + shadcn/ui** (código, não Figma).
✅ **Dark mode** primeiro.
✅ Vibe **NFL broadcast / GM cockpit**, não SaaS pastel.
✅ Cores dos times como **variáveis dinâmicas**, não hardcoded.
✅ Densidade de informação alta, mas hierarquia clara.
✅ Estados completos: loading, empty, error, populated.

❌ Não trocar stack.
❌ Não usar Material UI / Chakra / Ant.
❌ Não infantilizar.
❌ Não inventar features (focar em redesenhar o que já existe).

---

_Última atualização: 2026-05-05_
