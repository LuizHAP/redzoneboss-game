import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { NewsTitle } from './newsTitle';

import { gamePaths } from '@game/navigation/gamePaths';

describe('the headline of a story', () => {
  it('links each of two players and keeps the rest as text', () => {
    render(
      <h3>
        <NewsTitle
          title="Chiefs get Marcus Hill, Packers get Dan Lowe in a trade"
          players={[
            { id: 'a', name: 'Marcus Hill' },
            { id: 'b', name: 'Dan Lowe' },
          ]}
        />
      </h3>
    );

    expect(screen.getByRole('link', { name: 'Marcus Hill' })).toHaveAttribute(
      'href',
      gamePaths.player('a', 'news')
    );
    expect(screen.getByRole('link', { name: 'Dan Lowe' })).toHaveAttribute(
      'href',
      gamePaths.player('b', 'news')
    );
    expect(screen.getByRole('heading')).toHaveTextContent(
      'Chiefs get Marcus Hill, Packers get Dan Lowe in a trade'
    );
    expect(screen.getAllByRole('link')).toHaveLength(2);
  });

  it('links one player as before', () => {
    render(
      <h3>
        <NewsTitle title="Packers sign Dan Lowe" players={[{ id: 'b', name: 'Dan Lowe' }]} />
      </h3>
    );

    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('heading')).toHaveTextContent('Packers sign Dan Lowe');
  });
});
