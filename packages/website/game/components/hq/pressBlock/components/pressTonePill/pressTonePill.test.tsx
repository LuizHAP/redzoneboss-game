import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PressTonePill } from './pressTonePill';

describe('the tone pill', () => {
  it.each([
    ['confident', 'Confident', 'text-red-600'],
    ['humble', 'Humble', 'text-blue-600'],
    ['demanding', 'Demanding', 'text-amber-700'],
    ['evasive', 'Evasive', 'text-gray-600'],
  ] as const)('words and colors the %s tone', (tone, label, color) => {
    render(<PressTonePill tone={tone} />);

    expect(screen.getByText(label).className).toContain(color);
  });
});
