import { describe, expect, it } from 'vitest';

import { ENGAGEMENT_DASHBOARD } from './engagementDashboard';
import { GROUP_CHARTS } from './groupCharts';
import { IDEA_CHARTS } from './ideaCharts';

const sourceOf = (key: string) => IDEA_CHARTS.find((chart) => chart.key === key)?.query.source;
const votedOnly = [{ key: 'voted', value: true, operator: 'exact', type: 'event' }];

describe("the ideas board's charts", () => {
  it('sit on the engagement dashboard right after the group charts', () => {
    const keys = ENGAGEMENT_DASHBOARD.charts.map((chart) => chart.key);
    const at = keys.indexOf(GROUP_CHARTS[GROUP_CHARTS.length - 1]!.key);

    expect(keys.slice(at + 1, at + 5)).toEqual([
      'ideas_viewed_sent_voted_daily',
      'idea_votes_added_removed',
      'idea_votes_by_status',
      'ideas_board_to_vote_funnel',
    ]);
  });

  it('count visits, ideas sent and votes given per day', () => {
    const source = sourceOf('ideas_viewed_sent_voted_daily');

    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'ideas_viewed', custom_name: 'Visitas' }),
      expect.objectContaining({ event: 'idea_submitted', custom_name: 'Ideias enviadas' }),
      expect.objectContaining({
        event: 'idea_voted',
        custom_name: 'Votos',
        properties: votedOnly,
      }),
    ]);
    expect(source?.dateRange).toEqual({ date_from: '-30d' });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsLineGraph' });
  });

  it('set votes given against votes taken back', () => {
    const source = sourceOf('idea_votes_added_removed');

    expect(source?.series).toEqual([expect.objectContaining({ event: 'idea_voted' })]);
    expect(source?.breakdownFilter).toEqual({ breakdowns: [{ property: 'voted', type: 'event' }] });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsLineGraph' });
  });

  it('break the votes given down by the idea status', () => {
    const source = sourceOf('idea_votes_by_status');

    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'idea_voted', properties: votedOnly }),
    ]);
    expect(source?.breakdownFilter).toEqual({
      breakdowns: [{ property: 'status', type: 'event' }],
    });
    expect(source?.trendsFilter).toEqual({ display: 'ActionsBarValue' });
  });

  it('follow a visit to a vote within 7 days', () => {
    const source = sourceOf('ideas_board_to_vote_funnel');

    expect(source?.series).toEqual([
      expect.objectContaining({ event: 'ideas_viewed' }),
      expect.objectContaining({ event: 'idea_voted', properties: votedOnly }),
    ]);
    expect(source?.funnelsFilter).toEqual(
      expect.objectContaining({ funnelWindowInterval: 7, funnelWindowIntervalUnit: 'day' })
    );
  });
});
