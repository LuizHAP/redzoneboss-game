import { AGENDA_CHARTS } from './agendaCharts';
import { AGGRESSIVENESS_CHARTS } from './aggressivenessCharts';
import { trendsChart } from './chartQueries';
import { COACHING_CHARTS } from './coachingCharts';
import { GROUP_CHARTS } from './groupCharts';
import { IDEA_CHARTS } from './ideaCharts';
import { LEAGUE_CHARTS } from './leagueCharts';
import type { DashboardDefinition } from './types';

export const ENGAGEMENT_DASHBOARD: DashboardDefinition = {
  key: 'engagement',
  name: 'Redzone · Engajamento',
  description: 'Como as pessoas jogam: quanto, o quê e do que gostam.',
  charts: [
    trendsChart(
      {
        key: 'active_players_daily',
        name: 'Jogadores ativos por dia',
        description: 'Pessoas únicas com qualquer evento no site ou no jogo, por dia.',
      },
      { series: [{ event: null, math: 'dau' }] }
    ),
    trendsChart(
      {
        key: 'active_players_weekly',
        name: 'Jogadores ativos por semana',
        description: 'Pessoas únicas com qualquer evento, por semana, nos últimos 90 dias.',
      },
      { series: [{ event: null, math: 'dau' }], interval: 'week', dateFrom: '-90d' }
    ),
    trendsChart(
      {
        key: 'games_started_and_finished',
        name: 'Jogos começados e terminados',
        description: 'Jogos ao vivo que começaram e jogos que terminaram, por dia.',
      },
      {
        series: [
          { event: 'game_started', label: 'Começados' },
          { event: 'game_finished', label: 'Terminados' },
        ],
      }
    ),
    trendsChart(
      {
        key: 'games_finished_by_how',
        name: 'Como os jogos terminam',
        description: 'Jogados até o fim, snap a snap, ou simulados até o fim.',
      },
      { series: [{ event: 'game_finished' }], breakdown: 'finished_by', display: 'ActionsPie' }
    ),
    trendsChart(
      {
        key: 'game_results',
        name: 'Resultados dos jogadores',
        description: 'Vitórias, derrotas e empates dos jogos terminados.',
      },
      { series: [{ event: 'game_finished' }], breakdown: 'result', display: 'ActionsPie' }
    ),
    trendsChart(
      {
        key: 'season_depth',
        name: 'Até que semana as pessoas chegam',
        description: 'Jogadores únicos por semana da temporada alcançada.',
      },
      {
        series: [{ event: 'week_advanced', math: 'dau' }],
        breakdown: 'week',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'week_recaps_viewed',
        name: 'Resumos da semana vistos',
        description:
          'Resumos abertos na Central contra semanas avançadas pelo card ou pelo jogo ao vivo, por semana.',
      },
      {
        series: [
          { event: 'week_recap_viewed', label: 'Resumos vistos' },
          { event: 'week_advanced', properties: { via: 'card' }, label: 'Semanas avançadas' },
        ],
        interval: 'week',
        dateFrom: '-90d',
      }
    ),
    trendsChart(
      {
        key: 'playoff_advances_by_how',
        name: 'Como quem está fora termina os playoffs',
        description:
          'Semanas avançadas pelo card, pelo atalho de simular o resto ou de uma rodada assistida.',
      },
      {
        series: [{ event: 'week_advanced', properties: { playoff: true, out_of_playoffs: true } }],
        breakdown: 'via',
        display: 'ActionsPie',
      }
    ),
    trendsChart(
      {
        key: 'playoff_watches_by_round',
        name: 'Rodadas de playoff assistidas',
        description:
          'Rodadas assistidas e jogos abertos delas, por quem está fora dos playoffs, por rodada.',
      },
      {
        series: [
          { event: 'playoff_watch_opened', properties: { view: 'round' }, label: 'Rodadas' },
          { event: 'playoff_watch_opened', properties: { view: 'game' }, label: 'Jogos abertos' },
        ],
        breakdown: 'playoff_round',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'playoff_watches_ended_by_how',
        name: 'Como as rodadas assistidas terminam',
        description:
          'Assistidas até o fim ou puladas para o fim; as que não terminam foram deixadas.',
      },
      {
        series: [{ event: 'playoff_watch_ended', properties: { view: 'round' } }],
        breakdown: 'ended_by',
        display: 'ActionsPie',
      }
    ),
    trendsChart(
      {
        key: 'franchises_chosen',
        name: 'Franquias escolhidas',
        description: 'Os times que as pessoas escolhem.',
      },
      { series: [{ event: 'franchise_chosen' }], breakdown: 'team', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'features_used',
        name: 'Recursos usados',
        description: 'Jogadores únicos por recurso do catálogo de recursos, nos últimos 30 dias.',
      },
      {
        series: [{ event: 'feature_used', math: 'dau' }],
        breakdown: 'feature',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'fourth_down_decisions',
        name: 'Decisões de 4ª descida',
        description: 'Punt, field goal, go for it ou deixar o técnico decidir.',
      },
      { series: [{ event: 'fourth_down_decision' }], breakdown: 'decision', display: 'ActionsPie' }
    ),
    trendsChart(
      {
        key: 'coach_decides',
        name: 'O técnico decide as 4ª descidas',
        description: 'Vezes que ligaram (true) ou desligaram (false) as decisões automáticas.',
      },
      {
        series: [{ event: 'live_coach_decides_toggled' }],
        breakdown: 'enabled',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'live_speed',
        name: 'Velocidade escolhida na partida',
        description: 'Para qual velocidade as pessoas mudam a partida ao vivo.',
      },
      { series: [{ event: 'live_speed_changed' }], breakdown: 'speed', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'live_replays_by_speed',
        name: 'Replays do lance por velocidade',
        description:
          'Quantas vezes o último lance foi revisto, em velocidade normal ou câmera lenta.',
      },
      { series: [{ event: 'live_play_replayed' }], breakdown: 'speed', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'live_replays_by_play_type',
        name: 'Replays do lance por tipo de jogada',
        description:
          'Quantas vezes o último lance foi revisto, por corrida, passe, punt ou field goal.',
      },
      {
        series: [{ event: 'live_play_replayed' }],
        breakdown: 'play_type',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'live_pauses',
        name: 'Pausas na partida',
        description: 'Pausas por dia e jogadores que pausaram.',
      },
      {
        series: [
          { event: 'live_paused', label: 'Pausas' },
          { event: 'live_paused', math: 'dau', label: 'Jogadores' },
        ],
      }
    ),
    trendsChart(
      {
        key: 'roster_changes',
        name: 'Mudanças no elenco',
        description: 'Para qual situação os jogadores movem atletas do elenco.',
      },
      {
        series: [{ event: 'roster_status_changed' }],
        breakdown: 'status',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'player_injuries_by_weeks',
        name: 'Lesões por semanas fora',
        description: 'Lesões de jogadores do elenco do treinador, pelas semanas que ficam fora.',
      },
      { series: [{ event: 'player_injured' }], breakdown: 'weeks', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'roster_ir_moves_by_injury',
        name: 'Movimentos no elenco, com e sem lesão',
        description: 'Mudanças de situação no elenco, por jogador lesionado ou não.',
      },
      {
        series: [{ event: 'roster_status_changed' }],
        breakdown: 'injured',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'settings_changed',
        name: 'Configurações alteradas',
        description: 'Quais configurações as pessoas mudam.',
      },
      {
        series: [{ event: 'settings_changed' }],
        breakdown: 'settings',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'news_views_daily',
        name: 'Visitas à página de notícias',
        description: 'Aberturas da página de notícias da liga e jogadores únicos, por dia.',
      },
      {
        series: [
          { event: 'news_viewed', label: 'Visitas' },
          { event: 'news_viewed', math: 'dau', label: 'Jogadores' },
        ],
      }
    ),
    trendsChart(
      {
        key: 'central_clicks_by_destination',
        name: 'Cliques da Central por destino',
        description:
          'Cliques de cada linha da pauta da semana da Central (antes, a faixa Your decisions), para ver qual os técnicos seguem e comparar com as semanas antes da versão.',
      },
      {
        series: [
          {
            event: 'feature_used',
            properties: { feature: 'central.trade_proposals' },
            label: 'Ofertas de troca',
          },
          {
            event: 'feature_used',
            properties: { feature: 'central.renewals' },
            label: 'Renovações',
          },
          { event: 'feature_used', properties: { feature: 'central.draft' }, label: 'Draft' },
          {
            event: 'feature_used',
            properties: { feature: 'central.roster_cut' },
            label: 'Corte do elenco',
          },
          { event: 'feature_used', properties: { feature: 'central.job' }, label: 'Cargo' },
        ],
        display: 'ActionsBarValue',
        dateFrom: '-90d',
      }
    ),
    ...AGENDA_CHARTS,
    ...COACHING_CHARTS,
    ...GROUP_CHARTS,
    ...IDEA_CHARTS,
    ...LEAGUE_CHARTS,
    ...AGGRESSIVENESS_CHARTS,
    trendsChart(
      {
        key: 'player_pages_by_source',
        name: 'Páginas de jogador abertas',
        description:
          'Páginas de jogador abertas por semana, vindas de uma notícia, dos líderes da liga no Standings ou pelo endereço direto.',
      },
      {
        series: [{ event: 'player_page_viewed' }],
        breakdown: 'source',
        interval: 'week',
        dateFrom: '-90d',
      }
    ),
    trendsChart(
      {
        key: 'news_filters_by_type',
        name: 'Tipos de notícia mais filtrados',
        description: 'Qual tipo as pessoas escolhem no filtro da página de notícias.',
      },
      { series: [{ event: 'news_filtered' }], breakdown: 'type', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'job_status_viewed_daily',
        name: 'Cargo visto por dia',
        description: 'Quantas vezes o cargo do treinador foi mostrado, por dia e por status.',
      },
      { series: [{ event: 'job_status_viewed' }], breakdown: 'status' }
    ),
    trendsChart(
      {
        key: 'coach_dismissals_by_reason',
        name: 'Demissões por motivo',
        description: 'Treinadores demitidos, pela sequência de derrotas ou pela Black Monday.',
      },
      { series: [{ event: 'coach_dismissed' }], breakdown: 'reason', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'coach_dismissals_by_week',
        name: 'Demissões por semana da temporada',
        description: 'Em que semana os treinadores são demitidos.',
      },
      { series: [{ event: 'coach_dismissed' }], breakdown: 'week', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'job_offers_by_strength_rank',
        name: 'Propostas aceitas por força do elenco',
        description: 'A posição de força do elenco do time cuja proposta foi aceita.',
      },
      {
        series: [{ event: 'job_offer_accepted' }],
        breakdown: 'offer_strength_rank',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'press_answers_by_tone',
        name: 'Respostas da coletiva por tom',
        description: 'Que tom as pessoas escolhem ao responder a coletiva de imprensa.',
      },
      { series: [{ event: 'press_answered' }], breakdown: 'tone', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'press_answered_expired_daily',
        name: 'Coletivas respondidas e expiradas por dia',
        description: 'Perguntas respondidas contra perguntas que expiraram sem resposta, por dia.',
      },
      {
        series: [
          { event: 'press_answered', label: 'Respondidas' },
          { event: 'press_question_expired', label: 'Expiradas' },
        ],
      }
    ),
    trendsChart(
      {
        key: 'press_answers_by_repeats',
        name: 'Repetição do tom nas respostas',
        description:
          'Quantas das últimas três respostas já usavam o tom escolhido: quanto o efeito foi cortado.',
      },
      { series: [{ event: 'press_answered' }], breakdown: 'repeats', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'ranking_views_by_board_daily',
        name: 'Visitas ao ranking por tabela e dia',
        description: 'Quantas vezes o ranking de técnicos foi aberto, por dia e por tabela.',
      },
      { series: [{ event: 'ranking_viewed' }], breakdown: 'board' }
    ),
    trendsChart(
      {
        key: 'ranking_visibility_changes',
        name: 'Mudanças de visibilidade no ranking',
        description: 'Quantos técnicos escolheram aparecer no ranking e quantos saíram dele.',
      },
      {
        series: [{ event: 'ranking_visibility_changed' }],
        breakdown: 'visible',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'market_views_by_tab_daily',
        name: 'Visitas ao mercado por aba e dia',
        description:
          'Quantas vezes o mercado foi aberto, por dia e por aba (teto ou agentes livres).',
      },
      { series: [{ event: 'market_viewed' }], breakdown: 'tab' }
    ),
    trendsChart(
      {
        key: 'free_agent_offers_by_result',
        name: 'Propostas a agentes livres por resultado',
        description: 'Propostas aceitas contra recusadas.',
      },
      {
        series: [{ event: 'free_agent_offer_made' }],
        breakdown: 'result',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'free_agent_refusals_by_reason',
        name: 'Propostas recusadas por motivo',
        description: 'Por que os agentes livres ou o jogo recusaram a proposta.',
      },
      {
        series: [{ event: 'free_agent_offer_made', properties: { result: 'refused' } }],
        breakdown: 'reason',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'player_releases_daily',
        name: 'Dispensas por dia',
        description: 'Quantos jogadores os treinadores dispensaram, por dia.',
      },
      { series: [{ event: 'player_released' }] }
    ),
    trendsChart(
      {
        key: 'draft_views_by_state_daily',
        name: 'Visitas ao draft por estado e dia',
        description:
          'Quantas vezes o draft foi aberto, por dia e por estado (na vez, esperando, completo).',
      },
      { series: [{ event: 'draft_viewed' }], breakdown: 'state' }
    ),
    trendsChart(
      {
        key: 'draft_picks_by_maker',
        name: 'Escolhas do técnico no draft por autor',
        description: 'Escolhas feitas pelo técnico contra as feitas pelo auto-pick.',
      },
      { series: [{ event: 'draft_pick_made' }], breakdown: 'by', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'draft_simulations_by_mode',
        name: 'Simulações do draft por modo',
        description: 'Próxima escolha, até a minha escolha ou até o fim.',
      },
      { series: [{ event: 'draft_simulated' }], breakdown: 'mode', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'draft_passes_by_reason',
        name: 'Escolhas puladas no draft por motivo',
        description: 'Escolhas do técnico puladas por vontade dele ou por falta de espaço no teto.',
      },
      { series: [{ event: 'draft_pick_passed' }], breakdown: 'reason', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'drafts_completed_daily',
        name: 'Drafts completos por dia',
        description: 'Quantos drafts terminaram, por dia.',
      },
      { series: [{ event: 'draft_completed' }] }
    ),
    trendsChart(
      {
        key: 'renewal_views_by_state_daily',
        name: 'Visitas às renovações por estado e dia',
        description: 'Quantas vezes a página de renovações foi aberta, por dia e por janela.',
      },
      { series: [{ event: 'renewals_viewed' }], breakdown: 'state' }
    ),
    trendsChart(
      {
        key: 'renewal_offers_by_result',
        name: 'Propostas de renovação por resultado',
        description: 'Propostas aceitas, recusadas pelo jogador e barradas antes de ele responder.',
      },
      { series: [{ event: 'renewal_offered' }], breakdown: 'result', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'renewal_players_left_daily',
        name: 'Jogadores que saíram sem renovação por dia',
        description:
          'Quantos jogadores do técnico foram para a free agency por falta de renovação.',
      },
      { series: [{ event: 'renewal_players_left', math: 'sum', mathProperty: 'count' }] }
    ),
    trendsChart(
      {
        key: 'trades_by_result',
        name: 'Trocas propostas pelo técnico por resultado',
        description: 'Trocas aceitas, recusadas pelo outro time e barradas antes dele responder.',
      },
      { series: [{ event: 'trade_proposed' }], breakdown: 'result', display: 'ActionsBarValue' }
    ),
    trendsChart(
      {
        key: 'trade_proposals_by_answer',
        name: 'Propostas de troca da IA por resposta',
        description: 'Propostas dos outros times aceitas, recusadas ou barradas ao aceitar.',
      },
      {
        series: [{ event: 'trade_proposal_answered' }],
        breakdown: 'answer',
        display: 'ActionsBarValue',
      }
    ),
    trendsChart(
      {
        key: 'seasons_completed_started',
        name: 'Temporadas terminadas e começadas',
        description:
          'Temporadas que chegaram ao Super Bowl e temporadas novas abertas depois da offseason, por semana.',
      },
      {
        series: [
          { event: 'season_completed', label: 'Terminadas' },
          { event: 'season_started', label: 'Começadas' },
        ],
        interval: 'week',
        dateFrom: '-90d',
      }
    ),
  ],
};
