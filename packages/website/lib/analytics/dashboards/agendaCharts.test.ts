import { describe, expect, it } from 'vitest';

import { AGENDA_CHARTS } from './agendaCharts';
import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';

const sourceOf = (key: string) => AGENDA_CHARTS.find((chart) => chart.key === key)?.query.source;

describe("the agenda's charts", () => {
  it('sit on the engagement dashboard right after the Central clicks', () => {
    const keys = ENGAGEMENT_DASHBOARD.charts.map((chart) => chart.key);
    const at = keys.indexOf('central_clicks_by_destination');

    expect(keys.slice(at + 1, at + 5)).toEqual([
      'agenda_seen_and_followed',
      'agenda_items_opened',
      'agenda_first_game_funnel',
      'agenda_by_pending_count',
    ]);
  });

  it('count the coaches who saw the agenda and who opened an item, per day', () => {
    const source = sourceOf('agenda_seen_and_followed');

    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'agenda_shown', math: 'dau', custom_name: 'Viram' }),
      expect.objectContaining({
        event: 'agenda_item_opened',
        math: 'dau',
        custom_name: 'Abriram um item',
      }),
    ]);
    expect(source?.interval).toBe('day');
  });

  it('break the opened items down by type over 90 days', () => {
    const source = sourceOf('agenda_items_opened');

    expect(source?.series).toEqual([expect.objectContaining({ event: 'agenda_item_opened' })]);
    expect(source?.breakdownFilter).toEqual({ breakdowns: [{ property: 'item', type: 'event' }] });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsBarValue' });
    expect(source?.dateRange).toEqual({ date_from: '-90d' });
  });

  it('follow the first game from the agenda to a finished game within 7 days', () => {
    const source = sourceOf('agenda_first_game_funnel');

    expect(source?.series).toEqual([
      expect.objectContaining({
        event: 'agenda_shown',
        properties: [{ key: 'first_game', value: true, operator: 'exact', type: 'event' }],
      }),
      expect.objectContaining({
        event: 'agenda_item_opened',
        properties: [{ key: 'item', value: 'first_game', operator: 'exact', type: 'event' }],
      }),
      expect.objectContaining({ event: 'game_finished' }),
    ]);
    expect(source?.funnelsFilter).toEqual(
      expect.objectContaining({ funnelWindowInterval: 7, funnelWindowIntervalUnit: 'day' })
    );
  });

  it('break the agendas shown down by the pending count', () => {
    const source = sourceOf('agenda_by_pending_count');

    expect(source?.series).toEqual([expect.objectContaining({ event: 'agenda_shown' })]);
    expect(source?.breakdownFilter).toEqual({
      breakdowns: [{ property: 'pending_count', type: 'event' }],
    });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsBarValue' });
  });
});
