import { NEWS_TYPES } from '@endzone/shared/types/news';
import { describe, expect, it } from 'vitest';

import { NEWS_FILTER_LABELS, NEWS_TYPE_LABELS } from './newsTypeLabels';

describe('the news type labels', () => {
  it.each(NEWS_TYPES)('has a type label and a filter label for %s', (type) => {
    expect(NEWS_TYPE_LABELS[type]).toBeTruthy();
    expect(NEWS_FILTER_LABELS[type]).toBeTruthy();
  });

  it('calls the market type Market in both', () => {
    expect(NEWS_TYPE_LABELS.market).toBe('Market');
    expect(NEWS_FILTER_LABELS.market).toBe('Market');
  });
});
