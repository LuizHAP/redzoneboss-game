# Documentação dos Processos de Geração do Jogo

Esta documentação descreve detalhadamente como funcionam os principais processos de geração e simulação do Endzone Simulator, focando nos processos que são executados, sem entrar em detalhes técnicos de implementação.

## 1. GERAÇÃO DE TEMPORADA E JOGOS

### 1.1 Criação da Temporada

**Quando acontece:** Quando um usuário inicia uma nova temporada ou quando o sistema precisa criar uma temporada inicial.

**Processos executados:**

- Criação de uma nova entrada na tabela de seasons
- Definição da data de início da temporada (geralmente janeiro)
- Configuração do status da temporada como "regular_season"
- Inicialização da semana atual como 1
- Criação das configurações padrão da temporada

### 1.2 Geração do Calendário (Schedule)

**Quando acontece:** Após a criação da temporada, ou quando solicitado manualmente.

**Processos executados:**

1. **Coleta de Times:** Reúne todos os 32 times da NFL, organizados por conferência (AFC/NFC) e divisão (North/South/East/West)

2. **Definição de Confrontos:**
   - Cada time joga contra todos os times da mesma divisão (3 jogos)
   - Cada time joga contra 4 times de cada uma das outras 3 divisões da mesma conferência (4 jogos)
   - Cada time joga contra 4 times de uma divisão da conferência adversária (4 jogos)
   - Cada time joga contra 1 time de cada uma das outras 2 divisões da conferência adversária (2 jogos)
   - **Total:** 16 jogos por time (conforme temporada real da NFL)

3. **Distribuição de Mandos:**
   - Jogos em casa e fora são distribuídos equilibradamente
   - Times jogam aproximadamente metade dos jogos em casa
   - Alternância entre casa e fora ao longo da temporada

4. **Agendamento por Semana:**
   - Jogos são distribuídos ao longo de 17 semanas
   - Evita conflitos de datas entre times da mesma divisão
   - Considera feriados importantes (Thanksgiving, etc.)
   - Jogos de Monday Night Football são agendados

5. **Atribuição de Estádios:**
   - Cada jogo recebe o estádio do time mandante
   - Informações do estádio incluem nome, cidade e capacidade

### 1.3 Geração dos Playoffs

**Quando acontece:** Ao final da temporada regular (semana 17).

**Processos executados:**

1. **Classificação:** Ordena os times por desempenho na temporada regular
2. **Wild Card Round:** 6 jogos entre os classificados do 3º ao 7º lugar de cada conferência
3. **Divisional Round:** 4 jogos entre vencedores do Wild Card + 2 melhores da temporada regular
4. **Conference Championships:** 2 jogos entre vencedores do Divisional Round
5. **Super Bowl:** Final entre os 2 campeões de conferência

## 2. GERAÇÃO DE JOGADORES E TIMES

### 2.1 Criação do Roster Inicial

**Quando acontece:** Durante a configuração inicial do time.

**Processos executados:**

1. **Definição de Posições:** Cada time precisa de jogadores em todas as posições da NFL
2. **Distribuição por Qualidade:**
   - 1-2 jogadores "estrelas" (overall rating 85+)
   - 2-3 jogadores "bons" (overall rating 75-84)
   - 4-5 jogadores "regulares" (overall rating 65-74)
   - Resto como "rookies" ou "veteranos" (overall rating 50-64)

3. **Atribuição de Números:** Cada jogador recebe um número de camisa baseado na posição

### 2.2 Geração de Atributos dos Jogadores

**Quando acontece:** Durante a criação inicial e desenvolvimento ao longo da temporada.

**Processos executados:**

1. **Atributos Base:** Cada posição tem atributos específicos mais importantes
   - QB: Arm strength, accuracy, vision
   - RB: Speed, power, vision, elusiveness
   - WR: Speed, catching, route running
   - OL: Pass blocking, run blocking, strength
   - DL: Pass rush, run stop, strength
   - LB: Tackling, coverage, awareness
   - DB: Coverage, speed, ball hawk
   - K/P: Kick power, accuracy

2. **Variação Aleatória:** Cada atributo recebe uma variação de ±10 pontos para criar diversidade

3. **Cálculo do Overall Rating:** Média ponderada dos atributos baseada na importância para a posição

## 3. SIMULAÇÃO DE JOGOS

### 3.1 Preparação para o Jogo

**Quando acontece:** Quando um jogo é iniciado.

**Processos executados:**

1. **Seleção de Jogadores:** Escolhe os 11 jogadores titulares baseado no overall rating
2. **Definição de Formação:** Escolhe formações ofensivas e defensivas padrão
3. **Aplicação de Modificadores:**
   - Condições climáticas (chuva, neve, vento afetam passes)
   - Vantagem de casa (+2-3 pontos)
   - Lesões (jogadores podem se lesionar)

### 3.2 Simulação Play-by-Play

**Quando acontece:** Durante a execução do jogo.

**Processos executados:**

1. **Decisão de Jogadas Ofensivas:**
   - Baseado na situação (down, distance, campo, tempo)
   - Considera diferença no placar
   - Escolhe entre passe, corrida, field goal, punt

2. **Resposta Defensiva:**
   - Baseado na jogada ofensiva
   - Escolhe cobertura (man, zone) ou blitz
   - Ajusta baseado na formação

3. **Resolução da Jogada:**
   - Calcula probabilidade de sucesso baseada nos atributos
   - Aplica modificadores de OVR (overall rating)
   - Determina yards ganhos ou perdidos
   - Verifica touchdowns, first downs, turnovers

4. **Eventos Especiais:**
   - Field goals e extra points
   - Two-point conversions
   - Kickoffs e returns
   - Timeouts e mudanças de quarter

### 3.3 Controle de Tempo e Ritmo

**Quando acontece:** Durante toda a simulação.

**Processos executados:**

1. **Relógio do Jogo:** Diminui baseado no tipo de jogada (passes levam mais tempo)
2. **Intervalos:** Pausas entre quarters, halftime
3. **Velocidades de Simulação:** Instantâneo, rápido, normal, detalhado
4. **Limites de Segurança:** Evita loops infinitos com contadores de jogadas

## 4. DESENVOLVIMENTO DE JOGADORES

### 4.1 Desenvolvimento Pós-Jogo

**Quando acontece:** Após cada jogo da temporada regular.

**Processos executados:**

1. **Avaliação de Performance:**
   - Jogos disputados
   - Estatísticas individuais (passes completados, jardas corridas, etc.)
   - Impacto no resultado do time

2. **Cálculo de Melhoria:**
   - Jogadores jovens melhoram mais rápido
   - Performance boa acelera desenvolvimento
   - Posições específicas têm taxas diferentes

3. **Aplicação de Mudanças:**
   - Aumento gradual dos atributos
   - Atualização do overall rating
   - Limitação de crescimento máximo por temporada

### 4.2 Envelhecimento e Declínio

**Quando acontece:** No início de cada nova temporada.

**Processos executados:**

1. **Aumento de Idade:** Todos os jogadores envelhecem 1 ano
2. **Declínio Natural:** Jogadores com 30+ anos perdem atributos gradualmente
3. **Aposentadorias:** Jogadores muito velhos podem se aposentar
4. **Recuperação de Lesões:** Jogadores lesionados podem voltar

## 5. SISTEMA DE ESTATÍSTICAS

### 5.1 Rastreamento Durante Jogos

**Quando acontece:** Em tempo real durante simulações.

**Processos executados:**

1. **Estatísticas Individuais:**
   - Passes: Completados, tentados, jardas, touchdowns, interceptações
   - Corridas: Tentativas, jardas, touchdowns
   - Recepções: Alvo, completos, jardas, touchdowns
   - Defensivos: Tackles, sacks, interceptações, fumbles

2. **Estatísticas de Time:**
   - Jardas totais, passing, rushing
   - First downs, third down conversions
   - Turnovers, tempo de posse
   - Pontuação por quarter

### 5.2 Agregação Sazonal

**Quando acontece:** Ao final de cada semana/jogo.

**Processos executados:**

1. **Acumulação:** Soma todas as estatísticas de jogos individuais
2. **Classificações:** Calcula rankings por categoria
3. **Recordes:** Atualiza recordes pessoais e de time
4. **Relatórios:** Gera resumos semanais e sazonais

## 6. SIMULAÇÃO DE FUNDO (BACKGROUND)

### 6.1 Jogos Paralelos

**Quando acontece:** Enquanto o usuário assiste um jogo específico.

**Processos executados:**

1. **Identificação de Jogos:** Encontra todos os jogos da semana que não são do usuário
2. **Simulação Simplificada:** Usa lógica mais rápida sem detalhes visuais
3. **Atualização Contínua:** Mantém placar e status atualizados em tempo real
4. **Sincronização:** Atualiza banco de dados periodicamente

### 6.2 Controle de Ritmo

**Quando acontece:** Durante toda a temporada.

**Processos executados:**

1. **Velocidade Configurável:** Permite acelerar ou pausar simulações
2. **Limites de CPU:** Evita sobrecarga do sistema
3. **Priorização:** Jogos do usuário têm prioridade máxima
4. **Fallback:** Se falhar, jogos são simulados em lote

## 7. SISTEMA DE PROGRESSÃO TEMPORAL

### 7.1 Avanço de Semana

**Quando acontece:** Quando o usuário termina de assistir seu jogo semanal.

**Processos executados:**

1. **Simulação de Jogos Restantes:** Completa todos os jogos da semana
2. **Atualização de Estatísticas:** Registra resultados finais
3. **Desenvolvimento de Jogadores:** Aplica melhorias baseadas na performance
4. **Atualização de Classificações:** Recalcula standings da liga

### 7.2 Transição para Próxima Semana

**Quando acontece:** Após completar todos os jogos da semana.

**Processos executados:**

1. **Incremento da Semana:** Avança contador de semanas
2. **Atualização de Datas:** Calcula novas datas de jogos
3. **Preparação de Times:** Times se preparam para próxima semana
4. **Notificações:** Informa sobre próximos jogos importantes

## 8. SISTEMA DE DECISÕES DO USUÁRIO

### 8.1 Coin Toss

**Quando acontece:** No início de cada jogo.

**Processos executados:**

1. **Escolha do Usuário:** HEADS ou TAILS
2. **Lançamento:** Sistema determina resultado aleatório
3. **Decisão de Posse:** Vencedor escolhe receber ou chutar primeiro
4. **Definição Inicial:** Estabelece quem começa com a bola

### 8.2 Decisões Táticas

**Quando acontece:** Durante situações específicas do jogo.

**Processos executados:**

1. **Third Down:** Escolher correr ou passar
2. **Fourth Down:** Decidir go for it, field goal ou punt
3. **Two-Point Conversion:** Após touchdown, escolher 1 ou 2 pontos
4. **Defensive Calls:** Escolher cobertura ou blitz

### 8.3 Gerenciamento de Time

**Quando acontece:** Entre jogos.

**Processos executados:**

1. **Seleção de Jogadores:** Escolher titulares e reservas
2. **Táticas Gerais:** Definir abordagem ofensiva/defensiva
3. **Planejamento:** Preparar para próximos adversários

## 9. SISTEMA DE PERSISTÊNCIA

### 9.1 Salvamento de Estado

**Quando acontece:** Após cada ação significativa.

**Processos executados:**

1. **Estado do Jogo:** Salva placar, quarter, tempo, posse
2. **Estatísticas:** Registra todas as métricas do jogo
3. **Progressão:** Atualiza desenvolvimento de jogadores
4. **Configurações:** Mantém preferências do usuário

### 9.2 Backup e Recuperação

**Quando acontece:** Em caso de erros ou solicitações.

**Processos executados:**

1. **Pontos de Restauração:** Permite voltar estados anteriores
2. **Validação de Dados:** Verifica integridade das informações
3. **Correção Automática:** Conserta inconsistências encontradas
4. **Logs Detalhados:** Registra todas as operações para debugging

Esta documentação serve como guia para entender o fluxo completo de geração e simulação do jogo, facilitando futuros refactors e manutenções do código.
