import type { EventName } from '../types';

export interface InsightQuery {
  kind: 'InsightVizNode';
  source: { kind: string } & Record<string, unknown>;
}

export interface ChartDefinition {
  /** Stable across renames: the sync finds the insight by it. */
  key: string;
  name: string;
  description: string;
  /** The catalog events the chart reads; empty when it reads every event. */
  events: EventName[];
  query: InsightQuery;
}

export interface DashboardDefinition {
  key: string;
  name: string;
  description: string;
  charts: ChartDefinition[];
}

export interface ChartText {
  key: string;
  name: string;
  description: string;
}

export type ChartPropertyValue = string | boolean | { regex: string };

export interface ChartStep {
  event: EventName;
  properties?: Record<string, ChartPropertyValue>;
}

export interface ChartBreakdown {
  property: string;
  type: 'event' | 'person';
}

export interface TrendSeries {
  /** `null` counts every event, for "anyone active". */
  event: EventName | null;
  math?: 'total' | 'dau' | 'sum' | 'median' | 'avg';
  /** The numeric property `sum` adds up, `avg` averages or `median` takes the middle of. */
  mathProperty?: string;
  label?: string;
  /** Only the events whose properties have these values. */
  properties?: Record<string, ChartPropertyValue>;
}

export type TrendsDisplay =
  | 'ActionsLineGraph'
  | 'ActionsBar'
  | 'ActionsBarValue'
  | 'ActionsPie'
  | 'BoldNumber';
