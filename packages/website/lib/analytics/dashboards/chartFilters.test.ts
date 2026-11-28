import { describe, expect, it } from 'vitest';

import { propertyFilters } from './chartFilters';

describe("a chart's property filters", () => {
  it('matches plain values exactly, as the trends charts always did', () => {
    expect(propertyFilters({ playoff: true, view: 'round' })).toEqual([
      { key: 'playoff', value: true, operator: 'exact', type: 'event' },
      { key: 'view', value: 'round', operator: 'exact', type: 'event' },
    ]);
  });

  it('matches a regex value as a pattern', () => {
    expect(propertyFilters({ $pathname: { regex: '^/play(/|$)' } })).toEqual([
      { key: '$pathname', value: '^/play(/|$)', operator: 'regex', type: 'event' },
    ]);
  });
});
