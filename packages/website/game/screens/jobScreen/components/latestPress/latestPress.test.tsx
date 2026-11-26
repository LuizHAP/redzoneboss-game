import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LatestPress } from './latestPress';

import { makeAnsweredPressView, makePressView } from '@game/__tests__/mocks/pressView';

describe('the latest press conference on the job page', () => {
  it('shows the week, the kind, the question, the answer chosen and its three effects', () => {
    render(<LatestPress press={makeAnsweredPressView()} />);

    expect(screen.getByRole('heading', { name: 'Press conference' })).toBeInTheDocument();
    expect(screen.getByText('Answered')).toBeInTheDocument();
    expect(screen.getByText('After Week 8')).toBeInTheDocument();
    expect(screen.getByText('After a win')).toBeInTheDocument();
    expect(screen.getByText(/You beat the Chiefs 22-14/)).toBeInTheDocument();
    expect(screen.getByText(/A win is not enough/)).toBeInTheDocument();
    expect(screen.getByText('Owner')).toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument();
    expect(screen.getByText('Fans')).toBeInTheDocument();
    expect(screen.getByText('-1')).toBeInTheDocument();
    expect(screen.getByText('Locker room')).toBeInTheDocument();
    expect(screen.getByText('-2')).toBeInTheDocument();
  });

  it('renders nothing for a pending question', () => {
    const { container } = render(<LatestPress press={makePressView()} />);

    expect(container).toBeEmptyDOMElement();
  });
});
