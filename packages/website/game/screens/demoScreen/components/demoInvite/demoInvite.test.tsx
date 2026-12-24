import { fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DemoInvite } from './demoInvite';

import { demoSituationFor } from '@game/__tests__/mocks/demoServer/demoServerAnswers';
import { beginDemoGame, markDemoSimulated } from '@game/lib/demoGame/demoGames';

import { trackEvent } from '@/lib/analytics/trackEvent';

vi.mock('@/lib/analytics/trackEvent', () => ({ trackEvent: vi.fn() }));

describe('DemoInvite', () => {
  let end: () => void;

  beforeEach(() => {
    vi.mocked(trackEvent).mockClear();
    end = beginDemoGame(
      { gameId: 'demo-1', situation: demoSituationFor(0) },
      { homeTeamId: 'team-kc', awayTeamId: 'team-phi' }
    );
  });

  afterEach(() => {
    end();
    vi.unstubAllGlobals();
  });

  it('shows the invite title and text', () => {
    render(<DemoInvite gameId="demo-1" score={{ home: 10, away: 7 }} />);

    expect(screen.getByText('Fim do 1º quarto')).toBeInTheDocument();
    expect(screen.getByText(/Crie sua conta para continuar/)).toBeInTheDocument();
  });

  it('links the sign-up button to the sign-up page, marked as coming from the demo', () => {
    render(<DemoInvite gameId="demo-1" score={{ home: 10, away: 7 }} />);

    expect(screen.getByRole('link', { name: 'Criar conta para continuar' })).toHaveAttribute(
      'href',
      '/play/signup?utm_source=demo'
    );
  });

  it('starts another demo from a fresh page load on "Jogar de novo"', () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    render(<DemoInvite gameId="demo-1" score={{ home: 10, away: 7 }} />);

    fireEvent.click(screen.getByRole('button', { name: 'Jogar de novo' }));

    expect(assign).toHaveBeenCalledWith('/demo');
  });

  it('reports the end of a demo played to its end once, with the score, also when React runs the effect twice', () => {
    render(
      <StrictMode>
        <DemoInvite gameId="demo-1" score={{ home: 10, away: 7 }} />
      </StrictMode>
    );

    expect(trackEvent).toHaveBeenCalledExactlyOnceWith('demo_finished', {
      home_score: 10,
      away_score: 7,
      how: 'played',
    });
  });

  it('reports a demo simulated to its end as simulated', () => {
    markDemoSimulated('demo-1');

    render(<DemoInvite gameId="demo-1" score={{ home: 3, away: 0 }} />);

    expect(trackEvent).toHaveBeenCalledWith('demo_finished', {
      home_score: 3,
      away_score: 0,
      how: 'simulated',
    });
  });

  it('reports a tap on the sign-up link at once, and none on "Jogar de novo"', () => {
    vi.stubGlobal('location', { ...window.location, assign: vi.fn() });
    render(<DemoInvite gameId="demo-1" score={{ home: 10, away: 7 }} />);
    vi.mocked(trackEvent).mockClear();

    fireEvent.click(screen.getByRole('button', { name: 'Jogar de novo' }));
    expect(trackEvent).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('link', { name: 'Criar conta para continuar' }));
    expect(trackEvent).toHaveBeenCalledExactlyOnceWith('demo_signup_clicked', undefined, {
      sendInstantly: true,
    });
  });
});
