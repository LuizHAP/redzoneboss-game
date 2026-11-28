import type { EventName } from '../types';
import type { ChartBreakdown, ChartPropertyValue, ChartStep } from './types';

interface PropertyFilter {
  key: string;
  value: string | boolean;
  operator: 'exact' | 'regex';
  type: 'event';
}

export function propertyFilters(properties: Record<string, ChartPropertyValue>): PropertyFilter[] {
  return Object.entries(properties).map(([key, value]) =>
    typeof value === 'object'
      ? { key, value: value.regex, operator: 'regex', type: 'event' }
      : { key, value, operator: 'exact', type: 'event' }
  );
}

export function propertiesEntry(properties: Record<string, ChartPropertyValue> | undefined) {
  return properties === undefined ? {} : { properties: propertyFilters(properties) };
}

export function stepOf(step: EventName | ChartStep): ChartStep {
  return typeof step === 'string' ? { event: step } : step;
}

// PostHog's funnel runner reads only the single breakdown, not the `breakdowns` list.
export function funnelBreakdownEntry(breakdown: ChartBreakdown | undefined) {
  return breakdown === undefined
    ? {}
    : { breakdownFilter: { breakdown: breakdown.property, breakdown_type: breakdown.type } };
}

export function breakdownEntry(breakdown: ChartBreakdown | undefined) {
  return breakdown === undefined
    ? {}
    : { breakdownFilter: { breakdowns: [{ property: breakdown.property, type: breakdown.type }] } };
}
