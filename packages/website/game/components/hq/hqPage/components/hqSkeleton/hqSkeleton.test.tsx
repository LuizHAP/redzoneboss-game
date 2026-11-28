import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HqSkeleton } from './hqSkeleton';

describe('the Central skeleton', () => {
  it('is busy and holds four placeholders, two per column', () => {
    render(<HqSkeleton />);

    const skeleton = screen.getByTestId('hq-skeleton');
    expect(skeleton).toHaveAttribute('aria-busy', 'true');
    const columns = Array.from(skeleton.children);
    expect(columns).toHaveLength(2);
    columns.forEach((column) => expect(column.children).toHaveLength(2));
    expect(skeleton.querySelectorAll('.animate-pulse')).toHaveLength(4);
  });

  it('puts the agenda placeholder first, then the week card one', () => {
    render(<HqSkeleton />);

    const [agenda, weekCard] = Array.from(screen.getByTestId('hq-skeleton').children[0]!.children);
    expect(agenda).toHaveClass('order-1', 'h-64');
    expect(weekCard).toHaveClass('order-2', 'h-72');
  });
});
