import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlayerPhoto } from './playerPhoto';

const player = { firstName: 'Jordan', lastName: 'Love', number: 10 };
const link = 'https://static.www.nfl.com/image/upload/f_auto,q_auto/league/abc123';

describe('PlayerPhoto', () => {
  it("shows the player's photo, asked from the CDN at twice the circle's size", () => {
    render(<PlayerPhoto player={{ ...player, photoUrl: link }} />);

    expect(screen.getByRole('img', { name: 'Jordan Love' })).toHaveAttribute(
      'src',
      'https://static.www.nfl.com/image/upload/f_auto,q_auto,c_thumb,g_face,w_80,h_80/league/abc123'
    );
  });

  it('shows the number of a player with no photo', () => {
    render(<PlayerPhoto player={{ ...player, photoUrl: null }} />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  it('falls back to the number when the photo fails to load', () => {
    render(<PlayerPhoto player={{ ...player, photoUrl: link }} size="lg" />);

    fireEvent.error(screen.getByRole('img', { name: 'Jordan Love' }));

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  describe('with the initials as the fallback', () => {
    it.each([
      ['no photo', null],
      ['an empty photo link', ''],
    ])('shows JL for %s, with no image', (_label, photoUrl) => {
      render(<PlayerPhoto player={{ ...player, photoUrl }} fallback="initials" />);

      expect(screen.queryByRole('img')).not.toBeInTheDocument();
      expect(screen.getByText('JL')).toBeInTheDocument();
      expect(screen.queryByText('10')).not.toBeInTheDocument();
    });

    it('shows JL after the image fails to load', () => {
      render(<PlayerPhoto player={{ ...player, photoUrl: link }} fallback="initials" />);

      fireEvent.error(screen.getByRole('img', { name: 'Jordan Love' }));

      expect(screen.queryByRole('img')).not.toBeInTheDocument();
      expect(screen.getByText('JL')).toBeInTheDocument();
    });
  });
});
