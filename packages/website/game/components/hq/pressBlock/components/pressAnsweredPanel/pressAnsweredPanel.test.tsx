import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PressAnsweredPanel } from './pressAnsweredPanel';

import { makeAnsweredPressView } from '@game/__tests__/mocks/pressView';

const panel = (overrides = {}) =>
  render(<PressAnsweredPanel answered={makeAnsweredPressView(overrides).answered!} />);

describe('the answered press conference', () => {
  it('shows the tone chosen and its text', () => {
    panel();

    expect(screen.getByText('Demanding')).toBeInTheDocument();
    expect(screen.getByText(/A win is not enough/)).toBeInTheDocument();
  });

  it('shows each trust change signed and colored by its direction', () => {
    panel({ effect: { owner: 2, fans: -1, lockerRoom: 0 } });

    const [owner, fans, room] = screen.getAllByRole('listitem');
    expect(within(owner!).getByText('Owner')).toBeInTheDocument();
    expect(within(owner!).getByText('+2').className).toContain('text-green-500');
    expect(within(fans!).getByText('Fans')).toBeInTheDocument();
    expect(within(fans!).getByText('-1').className).toContain('text-red-500');
    expect(within(room!).getByText('Locker room')).toBeInTheDocument();
    expect(within(room!).getByText('0').className).toContain('text-muted-foreground');
  });

  it('says the effect was cut when the tone was repeated, and nothing when it was not', () => {
    const { unmount } = panel({ repeats: 1, factor: 0.6 });
    expect(screen.getByText(/so its effect was cut to 60%/)).toBeInTheDocument();
    unmount();

    panel({ repeats: 0, factor: 1 });
    expect(screen.queryByText(/effect was cut/)).not.toBeInTheDocument();
    expect(screen.getByText(/The next question comes after your next game/)).toBeInTheDocument();
  });
});
