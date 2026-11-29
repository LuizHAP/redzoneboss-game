import { describe, expect, it } from 'vitest';

import { COACHING_CHARTS } from './coachingCharts';
import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';

const chartOf = (key: string) => COACHING_CHARTS.find((chart) => chart.key === key);

describe("the coaching market's charts", () => {
  it('sit on the engagement dashboard right after the agenda', () => {
    const keys = ENGAGEMENT_DASHBOARD.charts.map((chart) => chart.key);
    const at = keys.indexOf('agenda_by_pending_count');

    expect(keys.slice(at + 1, at + 1 + COACHING_CHARTS.length)).toEqual(
      COACHING_CHARTS.map((chart) => chart.key)
    );
  });

  it('take the median firings and owner firings of a Black Monday, per week', () => {
    const chart = chartOf('league_coaches_fired_per_season');
    const source = chart?.query.source;

    expect(chart?.events).toEqual(['league_coaches_fired']);
    expect(source?.series).toEqual([
      expect.objectContaining({
        event: 'league_coaches_fired',
        math: 'median',
        math_property: 'firings',
        custom_name: 'Demissões',
      }),
      expect.objectContaining({
        event: 'league_coaches_fired',
        math: 'median',
        math_property: 'for_owner_trust',
        custom_name: 'Pela confiança do dono',
      }),
    ]);
    expect(source?.interval).toBe('week');
    expect(source?.dateRange).toEqual({ date_from: '-90d' });
  });

  it('count the offers made and the answers, broken down by answer', () => {
    const chart = chartOf('employed_offers_by_answer');
    const source = chart?.query.source;

    expect(chart?.events).toEqual(['employed_offer_made', 'employed_offer_answered']);
    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'employed_offer_made' }),
      expect.objectContaining({ event: 'employed_offer_answered' }),
    ]);
    expect(source?.breakdownFilter).toEqual({
      breakdowns: [{ property: 'answer', type: 'event' }],
    });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsBarValue' });
  });

  it('count the accepted offers by strength gap beside the offers opened from the Central', () => {
    const chart = chartOf('employed_offers_taken_by_rank_gap');
    const source = chart?.query.source;

    expect(source?.series).toEqual([
      expect.objectContaining({
        event: 'employed_offer_answered',
        properties: [{ key: 'answer', value: 'accepted', operator: 'exact', type: 'event' }],
      }),
      expect.objectContaining({
        event: 'feature_used',
        custom_name: 'Ofertas abertas pela Central',
        properties: [
          { key: 'feature', value: 'central.job_offer', operator: 'exact', type: 'event' },
        ],
      }),
    ]);
    expect(source?.breakdownFilter).toEqual({
      breakdowns: [{ property: 'rank_gap', type: 'event' }],
    });
  });
});
