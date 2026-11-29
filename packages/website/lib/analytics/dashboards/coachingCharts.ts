import { trendsChart } from './chartQueries';
import type { ChartDefinition } from './types';

export const COACHING_CHARTS: ChartDefinition[] = [
  trendsChart(
    {
      key: 'league_coaches_fired_per_season',
      name: 'Demissões de técnicos da IA por Black Monday',
      description:
        'Mediana de técnicos da IA demitidos numa Black Monday e de quantos foram pela confiança do dono. A faixa a observar é de 3 a 10.',
    },
    {
      series: [
        {
          event: 'league_coaches_fired',
          math: 'median',
          mathProperty: 'firings',
          label: 'Demissões',
        },
        {
          event: 'league_coaches_fired',
          math: 'median',
          mathProperty: 'for_owner_trust',
          label: 'Pela confiança do dono',
        },
      ],
      interval: 'week',
      dateFrom: '-90d',
    }
  ),
  trendsChart(
    {
      key: 'employed_offers_by_answer',
      name: 'Ofertas a técnicos empregados por resposta',
      description:
        'Ofertas feitas por times que demitiram o técnico e como o jogador respondeu: aceitou, recusou ou deixou expirar.',
    },
    {
      series: [
        { event: 'employed_offer_made', label: 'Feitas' },
        { event: 'employed_offer_answered' },
      ],
      breakdown: 'answer',
      display: 'ActionsBarValue',
      dateFrom: '-90d',
    }
  ),
  trendsChart(
    {
      key: 'employed_offers_taken_by_rank_gap',
      name: 'Ofertas aceitas por diferença de força',
      description:
        'Ofertas aceitas por diferença de força do elenco entre o time oferecido e o do jogador, ao lado das ofertas abertas pela Central.',
    },
    {
      series: [
        { event: 'employed_offer_answered', properties: { answer: 'accepted' } },
        {
          event: 'feature_used',
          properties: { feature: 'central.job_offer' },
          label: 'Ofertas abertas pela Central',
        },
      ],
      breakdown: 'rank_gap',
      display: 'ActionsBarValue',
      dateFrom: '-90d',
    }
  ),
];
