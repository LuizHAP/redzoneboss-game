import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { IdeaStatusBadge } from './ideaStatusBadge';

describe('IdeaStatusBadge', () => {
  it.each([
    ['voting', 'Em votação'],
    ['planned', 'Planejado'],
    ['in_progress', 'Em andamento'],
    ['done', 'Feito'],
  ] as const)('labels %s as %s', (status, label) => {
    render(<IdeaStatusBadge status={status} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });
});
