import type { AdminCareer } from '@endzone/league/services/fastForward/listCareers/types';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CareerFastForwardScreen } from './careerFastForwardScreen';

const startFastForward = vi.fn();
const fastForwardStep = vi.fn();
const cancelFastForward = vi.fn();
vi.mock('@admin/server/actions/careers/startFastForward', () => ({
  startFastForward: (input: unknown) => startFastForward(input),
}));
vi.mock('@admin/server/actions/careers/fastForwardStep', () => ({
  fastForwardStep: (input: unknown) => fastForwardStep(input),
}));
vi.mock('@admin/server/actions/careers/cancelFastForward', () => ({
  cancelFastForward: (input: unknown) => cancelFastForward(input),
}));

const POSITION = { seasonId: 's', year: 2026, week: 1, totalWeeks: 18, stage: 'regular' } as const;
const CAREER: AdminCareer = {
  careerId: 'career-1',
  ownerUserId: 'u1',
  ownerUsername: 'luiz',
  ownerIsAdmin: true,
  teamId: 'team-kc',
  teamName: 'Kansas City Chiefs',
  position: POSITION,
  mark: null,
  held: false,
};
const NAMES = { 'team-buf': 'Buffalo Bills' };

function weekStep(week: number, done: boolean) {
  return {
    ok: true,
    data: {
      closed: {
        kind: 'week',
        week,
        team: {
          kind: 'played',
          gameId: `g${week}`,
          teamScore: 24,
          opponentScore: 17,
          opponentId: 'team-buf',
        },
      },
      position: { ...POSITION, week: week + 1 },
      ms: 800,
      done,
    },
  };
}

describe('the career fast-forward screen', () => {
  beforeEach(() => {
    startFastForward.mockReset().mockResolvedValue({ ok: true, data: POSITION });
    fastForwardStep.mockReset();
    cancelFastForward.mockReset().mockResolvedValue({ ok: true, data: POSITION });
  });

  it('runs one week per call until the target, listing each week as it closes', async () => {
    fastForwardStep
      .mockResolvedValueOnce(weekStep(1, false))
      .mockResolvedValueOnce(weekStep(2, true));
    const user = userEvent.setup();
    render(<CareerFastForwardScreen career={CAREER} runningHere={false} teamNames={NAMES} />);

    await user.click(screen.getByRole('radio', { name: /Até fechar a semana/ }));
    await user.clear(screen.getByRole('spinbutton', { name: 'Semana' }));
    await user.type(screen.getByRole('spinbutton', { name: 'Semana' }), '2');
    await user.click(screen.getByRole('button', { name: 'Avançar' }));

    expect(await screen.findByText('Chegou ao alvo')).toBeInTheDocument();
    expect(startFastForward).toHaveBeenCalledWith({
      careerId: 'career-1',
      target: { kind: 'week', week: 2 },
    });
    expect(fastForwardStep).toHaveBeenCalledTimes(2);
    expect(screen.getByText('Semana 1 · V 24–17 contra Buffalo Bills')).toBeInTheDocument();
    expect(screen.getByText('Semana 2 · V 24–17 contra Buffalo Bills')).toBeInTheDocument();
    expect(screen.getByText(/2026 · semana 3/)).toBeInTheDocument();
  });

  it("asks for the owner's username when the career is a player's, then starts with it", async () => {
    startFastForward
      .mockResolvedValueOnce({ ok: false, error: 'confirm_owner', message: 'Confirme o dono.' })
      .mockResolvedValueOnce({ ok: true, data: POSITION });
    fastForwardStep.mockResolvedValueOnce(weekStep(1, true));
    const user = userEvent.setup();
    render(
      <CareerFastForwardScreen
        career={{ ...CAREER, ownerIsAdmin: false }}
        runningHere={false}
        teamNames={NAMES}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Avançar' }));
    await user.type(
      await screen.findByRole('textbox', { name: 'Nome de usuário do dono' }),
      'luiz'
    );
    await user.click(screen.getByRole('button', { name: 'Avançar' }));

    await waitFor(() =>
      expect(startFastForward).toHaveBeenLastCalledWith({
        careerId: 'career-1',
        target: { kind: 'superBowl' },
        confirmOwner: 'luiz',
      })
    );
    expect(await screen.findByText('Chegou ao alvo')).toBeInTheDocument();
  });

  it('stops at a failed week and shows why', async () => {
    fastForwardStep.mockResolvedValueOnce(weekStep(1, false)).mockResolvedValueOnce({
      ok: false,
      error: 'not_allowed',
      message: 'A semana 2 falhou: boom',
    });
    const user = userEvent.setup();
    render(<CareerFastForwardScreen career={CAREER} runningHere={false} teamNames={NAMES} />);

    await user.click(screen.getByRole('button', { name: 'Avançar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A semana 2 falhou: boom');
    expect(fastForwardStep).toHaveBeenCalledTimes(2);
  });

  it('says another admin is running the career and offers nothing to start', () => {
    render(
      <CareerFastForwardScreen
        career={{ ...CAREER, held: true }}
        runningHere={false}
        teamNames={NAMES}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent('Outro admin está avançando');
    expect(screen.getByRole('button', { name: 'Avançar' })).toBeDisabled();
  });

  it("continues this admin's own run without starting a new one", async () => {
    fastForwardStep.mockResolvedValueOnce(weekStep(1, true));
    const user = userEvent.setup();
    render(
      <CareerFastForwardScreen career={{ ...CAREER, held: true }} runningHere teamNames={NAMES} />
    );

    await user.click(screen.getByRole('button', { name: 'Continuar o avanço' }));

    expect(await screen.findByText('Chegou ao alvo')).toBeInTheDocument();
    expect(startFastForward).not.toHaveBeenCalled();
  });
});
