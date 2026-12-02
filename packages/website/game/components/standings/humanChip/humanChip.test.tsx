import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HumanChip } from './humanChip';

describe('the human chip', () => {
  it('shows the username as text', () => {
    const { container } = render(<HumanChip username="<i>ana</i>" />);

    expect(screen.getByText('<i>ana</i>')).toBeVisible();
    expect(container.querySelector('i')).toBeNull();
  });
});
