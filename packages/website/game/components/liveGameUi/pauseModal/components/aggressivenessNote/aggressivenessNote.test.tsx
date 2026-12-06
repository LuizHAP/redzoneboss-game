import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AggressivenessNote } from './aggressivenessNote';

describe('AggressivenessNote', () => {
  it('says the new level starts on the next play', () => {
    render(<AggressivenessNote startsNextPlay />);

    expect(screen.getByTestId('aggressiveness-note')).toHaveTextContent(
      'Vale a partir da próxima jogada'
    );
  });

  it('draws nothing otherwise', () => {
    render(<AggressivenessNote startsNextPlay={false} />);

    expect(screen.queryByTestId('aggressiveness-note')).not.toBeInTheDocument();
  });
});
