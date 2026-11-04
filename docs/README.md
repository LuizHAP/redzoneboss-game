# Documentação do Projeto Endzone Simulator

Esta pasta contém toda a documentação técnica e de processos do projeto Endzone Simulator.

## 📋 Índice da Documentação

### 🏗️ Arquitetura e Estrutura

- **[FILE_STRUCTURE.md](archive/FILE_STRUCTURE.md)** - Organização dos arquivos e estrutura do projeto
- **[Local Supabase](../CLAUDE.md#local-supabase)** - Banco de dados local (Supabase Postgres) e migrations
- **[DEMO_LEAGUE.md](DEMO_LEAGUE.md)** - Liga fictícia de demonstração para o print da Central no site
- **[marketing/](marketing/LAUNCH_PLAN.md)** - Plano de lançamento, posts para o X e abordagem de parceiros

### 🎮 Sistema de Jogo

- **[GAME_GENERATION_PROCESSES.md](GAME_GENERATION_PROCESSES.md)** - Processos de geração e simulação de jogos
- **[specs/081-stateless-live-game](../specs/081-stateless-live-game/research.md)** - Jogo ao vivo salvo a cada snap e os outros jogos da semana decididos no kickoff
- **[SEASON_SETUP_GUIDE.md](archive/SEASON_SETUP_GUIDE.md)** - Guia de configuração de temporada
- **[SCORING_AND_STATS.md](archive/SCORING_AND_STATS.md)** - Pontuação, stats e progressão semanal

### 👥 Sistema de Jogadores

- **[PLAYER_STATS_SYSTEM.md](archive/PLAYER_STATS_SYSTEM.md)** - Sistema de estatísticas dos jogadores
- **[OVR_SYSTEM_IMPLEMENTATION.md](archive/OVR_SYSTEM_IMPLEMENTATION.md)** - Sistema de Overall Rating (OVR)

### 🐛 Correções e Bugs

- **[BUG_FIX_SCORING_INFLATION.md](archive/BUG_FIX_SCORING_INFLATION.md)** - Correção da inflação de pontuação

### 🧮 Simulação e serviços (do antigo backend)

- **[GAME_GENERATION_DOCUMENTATION.md](GAME_GENERATION_DOCUMENTATION.md)** - Geração de jogos
- **[SIMULATION_FLOWS_DOCUMENTATION.md](SIMULATION_FLOWS_DOCUMENTATION.md)** - Fluxos de simulação
- **[SIMULATION_ANALYSIS.md](SIMULATION_ANALYSIS.md)** - Análise da simulação
- **[WEEK_SIMULATION_FLOW.md](WEEK_SIMULATION_FLOW.md)** - Fluxo da simulação da semana
- **[RECEIVER_STATS_INVESTIGATION.md](RECEIVER_STATS_INVESTIGATION.md)** - Investigação de stats de recebedores
- **[WR_STATS_DISTRIBUTION_FIX.md](WR_STATS_DISTRIBUTION_FIX.md)** - Distribuição de stats de WR
- **[OVR_SYSTEM.md](OVR_SYSTEM.md)** - Sistema de OVR
- **[SERVICES.md](SERVICES.md)** - Serviços de OVR, matchup e depth chart

### 💻 Desenvolvimento

- **[STYLE_GUIDE.md](STYLE_GUIDE.md)** - Guia de estilo e boas práticas de código
- **[clean-code.md](clean-code.md)** - Princípios de código limpo
- **[TESTING.md](TESTING.md)** - Estratégias e guias de testes
- **[REFACTORING_PROGRESS.md](archive/REFACTORING_PROGRESS.md)** - Progresso das refatorações

## 📝 Notas Importantes

- Esta documentação é mantida atualizada com as mudanças do código
- Os arquivos seguem convenções de nomenclatura em inglês
- Novos documentos devem ser adicionados nesta pasta
- Apenas `AGENTS.md` e `CLAUDE.md` permanecem na raiz do projeto

## 🔗 Referências Cruzadas

Para uma visão geral das funcionalidades do projeto, consulte:

- `AGENTS.md` - Guia para assistentes de IA e configurações
- `CLAUDE.md` - Configurações específicas do Claude
