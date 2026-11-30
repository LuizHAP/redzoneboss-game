import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import IdeasLoading from './loading';

describe('the ideas loading state', () => {
  it('announces the loading as a status', () => {
    render(<IdeasLoading />);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando ideias…');
  });
});
