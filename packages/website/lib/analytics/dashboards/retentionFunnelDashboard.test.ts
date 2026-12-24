import { describe, expect, it } from 'vitest';

import { DASHBOARDS } from './dashboardDefinitions';
import { RETENTION_FUNNEL_DASHBOARD } from './retentionFunnelDashboard';

const FIRST_SHOWING = [
  { key: 'tutorial', value: 'first_game', operator: 'exact', type: 'event' },
  { key: 'replay', value: false, operator: 'exact', type: 'event' },
];

const sourceOf = (key: string) =>
  RETENTION_FUNNEL_DASHBOARD.charts.find((chart) => chart.key === key)?.query.source;

describe('the retention funnel dashboard', () => {
  it('is declared and listed', () => {
    expect(RETENTION_FUNNEL_DASHBOARD.key).toBe('retention_funnel');
    expect(RETENTION_FUNNEL_DASHBOARD.name).toBe('Redzone · Funil de retenção');
    expect(DASHBOARDS).toContain(RETENTION_FUNNEL_DASHBOARD);
  });

  it('follows the visitor to the first finished game in 7 days, by the first page source', () => {
    const source = sourceOf('funnel_by_source');

    expect(source?.series).toEqual([
      expect.objectContaining({ event: '$pageview' }),
      expect.objectContaining({ event: 'account_created' }),
      expect.objectContaining({ event: 'franchise_chosen' }),
      expect.objectContaining({
        event: 'play_called',
        properties: [{ key: 'first_of_game', value: true, operator: 'exact', type: 'event' }],
      }),
      expect.objectContaining({ event: 'game_finished' }),
    ]);
    expect(source?.funnelsFilter).toEqual(
      expect.objectContaining({
        funnelOrderType: 'ordered',
        funnelWindowInterval: 7,
        funnelWindowIntervalUnit: 'day',
        breakdownAttributionType: 'first_touch',
      })
    );
    expect(source?.breakdownFilter).toEqual({
      breakdown: '$session_entry_utm_source',
      breakdown_type: 'event',
    });
  });

  it('shows the return to the game on each of the 7 days after the account, by source', () => {
    const source = sourceOf('return_by_day_by_source');

    expect(source?.retentionFilter).toEqual(
      expect.objectContaining({
        period: 'Day',
        totalIntervals: 8,
        targetEntity: { id: 'account_created', name: 'account_created', type: 'events' },
        returningEntity: {
          id: '$pageview',
          name: '$pageview',
          type: 'events',
          properties: [
            { key: '$pathname', value: '^/play(/|$)', operator: 'regex', type: 'event' },
          ],
        },
      })
    );
    expect(source?.breakdownFilter).toEqual({
      breakdowns: [{ property: '$initial_utm_source', type: 'person' }],
    });
  });

  it('charts the median session and where sessions stop', () => {
    expect(sourceOf('session_duration_median')?.series).toEqual([
      expect.objectContaining({
        event: 'session_ended',
        math: 'median',
        math_property: 'duration_seconds',
      }),
    ]);
    expect(sourceOf('sessions_by_last_screen')).toEqual(
      expect.objectContaining({
        series: [expect.objectContaining({ event: 'session_ended', math: 'total' })],
        breakdownFilter: { breakdowns: [{ property: 'last_screen', type: 'event' }] },
      })
    );
  });

  it('charts the accounts by the stored source', () => {
    expect(sourceOf('accounts_by_stored_source')).toEqual(
      expect.objectContaining({
        series: [expect.objectContaining({ event: 'account_created' })],
        breakdownFilter: { breakdowns: [{ property: 'utm_source', type: 'event' }] },
      })
    );
  });

  it('follows a first showing of the guided game through its steps within a day', () => {
    const chart = RETENTION_FUNNEL_DASHBOARD.charts.find(({ key }) => key === 'guided_game_steps');

    expect(chart?.name).toBe('Primeira partida guiada: até onde vão');
    expect(chart?.query.source.series).toEqual([
      expect.objectContaining({ event: 'tutorial_shown', properties: FIRST_SHOWING }),
      ...['snap', 'play_call', 'fourth_down', 'speed'].map((step) =>
        expect.objectContaining({
          event: 'tutorial_step_completed',
          properties: [
            ...FIRST_SHOWING,
            { key: 'step', value: step, operator: 'exact', type: 'event' },
          ],
        })
      ),
    ]);
    expect(chart?.query.source.funnelsFilter).toEqual(
      expect.objectContaining({ funnelWindowInterval: 1, funnelWindowIntervalUnit: 'day' })
    );
  });

  it('shows where the first showings are skipped, by step', () => {
    const chart = RETENTION_FUNNEL_DASHBOARD.charts.find(({ key }) => key === 'guided_game_skips');

    expect(chart?.name).toBe('Onde pulam a trilha');
    expect(chart?.query.source).toEqual(
      expect.objectContaining({
        series: [expect.objectContaining({ event: 'tutorial_skipped', properties: FIRST_SHOWING })],
        breakdownFilter: { breakdowns: [{ property: 'step', type: 'event' }] },
      })
    );
  });

  it('follows a first showing to a finished game within a day', () => {
    const chart = RETENTION_FUNNEL_DASHBOARD.charts.find(
      ({ key }) => key === 'guided_game_to_finish'
    );

    expect(chart?.name).toBe('Da trilha ao jogo terminado');
    expect(chart?.query.source.series).toEqual([
      expect.objectContaining({ event: 'tutorial_shown', properties: FIRST_SHOWING }),
      expect.objectContaining({ event: 'game_finished' }),
    ]);
    expect(chart?.query.source.funnelsFilter).toEqual(
      expect.objectContaining({ funnelWindowInterval: 1, funnelWindowIntervalUnit: 'day' })
    );
  });

  it('leaves the test accounts out of every chart', () => {
    expect(
      RETENTION_FUNNEL_DASHBOARD.charts.map((chart) => chart.query.source.filterTestAccounts)
    ).toEqual(Array.from({ length: 10 }, () => true));
  });

  it('follows a demo visitor to an account within 7 days, by the first page source', () => {
    const chart = RETENTION_FUNNEL_DASHBOARD.charts.find(({ key }) => key === 'demo_to_account');
    const source = chart?.query.source;

    expect(chart?.name).toBe('Da demo à conta criada');
    expect(source?.series).toEqual([
      expect.objectContaining({
        event: '$pageview',
        properties: [{ key: '$pathname', value: '/demo', operator: 'exact', type: 'event' }],
      }),
      expect.objectContaining({ event: 'demo_started' }),
      expect.objectContaining({ event: 'demo_finished' }),
      expect.objectContaining({ event: 'demo_signup_clicked' }),
      expect.objectContaining({ event: 'account_created' }),
    ]);
    expect(source?.funnelsFilter).toEqual(
      expect.objectContaining({ funnelWindowInterval: 7, funnelWindowIntervalUnit: 'day' })
    );
    expect(source?.breakdownFilter).toEqual({
      breakdown: '$session_entry_utm_source',
      breakdown_type: 'event',
    });
  });

  it('shows how the demos end, by how they were played to the end', () => {
    const chart = RETENTION_FUNNEL_DASHBOARD.charts.find(({ key }) => key === 'demo_how_it_ends');

    expect(chart?.name).toBe('Como a demo termina');
    expect(chart?.query.source).toEqual(
      expect.objectContaining({
        series: [expect.objectContaining({ event: 'demo_finished' })],
        breakdownFilter: { breakdowns: [{ property: 'how', type: 'event' }] },
      })
    );
  });
});
