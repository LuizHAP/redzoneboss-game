import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { OvrChip } from './ovrChip';

describe('OvrChip', () => {
  it.each([
    [94, 'text-yellow-700'],
    [85, 'text-green-700'],
    [75, 'text-blue-700'],
    [65, 'text-orange-700'],
    [52, 'text-red-700'],
  ])('colours %i by its band', (rating, tone) => {
    render(<OvrChip rating={rating} />);

    expect(screen.getByLabelText(`OVR ${rating}`)).toHaveClass(tone);
    expect(screen.getByLabelText(`OVR ${rating}`)).toHaveTextContent(String(rating));
  });
});
