import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { JobMeter } from './jobMeter';

describe('a trust meter', () => {
  it('fills the bar to the value and marks it by band', () => {
    const { rerender } = render(<JobMeter label="Owner" value={60} delta={0} size="small" />);
    const fill = () => screen.getByRole('meter').firstElementChild as HTMLElement;

    expect(fill().style.width).toBe('60%');
    expect(fill().className).toContain('bg-green-500');
    rerender(<JobMeter label="Owner" value={40} delta={0} size="small" />);
    expect(fill().className).toContain('bg-amber-500');
    rerender(<JobMeter label="Owner" value={20} delta={0} size="small" />);
    expect(fill().className).toContain('bg-red-500');
  });

  it('signs the change and colours it', () => {
    const { rerender } = render(<JobMeter label="Fans" value={50} delta={4} size="small" />);
    expect(screen.getByText('+4').className).toContain('text-green-500');
    rerender(<JobMeter label="Fans" value={50} delta={-2} size="small" />);
    expect(screen.getByText('-2').className).toContain('text-red-500');
  });

  it('names the last game and shows the note on the large size', () => {
    render(<JobMeter label="Fans" value={50} delta={2} size="large" note="Why it moved." />);

    expect(screen.getByText(/\+2/)).toHaveTextContent('+2 last game');
    expect(screen.getByText('Why it moved.')).toBeInTheDocument();
  });
});
