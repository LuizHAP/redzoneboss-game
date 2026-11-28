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

  it('runs an admin career to a scenario, marking the steered weeks and listing no pending call', async () => {
    const steered = weekStep(1, false);
    steered.data.closed.team = {
      ...steered.data.closed.team,
      steered: true,
    } as typeof steered.data.closed.team;
    const pending = {
      ok: true,
      data: {
        closed: { kind: 'pending', week: 2 },
        position: { ...POSITION, week: 2 },
        ms: 900,
        done: false,
      },
    };
    const done = weekStep(2, true);
    fastForwardStep
      .mockResolvedValueOnce(steered)
      .mockResolvedValueOnce(pending)
      .mockResolvedValueOnce({ ok: true, data: { ...done.data, steeredGames: 2 } });
    const user = userEvent.setup();
    render(<CareerFastForwardScreen career={CAREER} runningHere={false} teamNames={NAMES} />);

    expect(screen.getByText('Calendário')).toBeInTheDocument();
    expect(screen.getByText('Cenário')).toBeInTheDocument();
    expect(
      screen.getByText(
        'O time joga os próprios jogos pelo motor; só o resultado é escolhido. Os outros jogos da liga seguem normais.'
      )
    ).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'Eliminado em' }));
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Rodada de Eliminado em' }),
      'Divisional'
    );
    expect(screen.getByText('Vai parar logo depois da rodada Divisional.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Avançar' }));

    expect(await screen.findByText('Chegou ao alvo')).toBeInTheDocument();
    expect(startFastForward).toHaveBeenCalledWith({
      careerId: 'career-1',
      target: { kind: 'scenario', scenario: { kind: 'eliminated', round: 'divisional' } },
    });
    expect(fastForwardStep).toHaveBeenCalledTimes(3);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByText('resultado escolhido')).toHaveLength(1);
    expect(
      screen.getByText(
        'Cenário alcançado: eliminado na rodada Divisional. 2 jogos do time tiveram o resultado escolhido.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/só a variação da semente foi escolhida\.$/)).toBeInTheDocument();
  });

  it('says a "fired" run stops at the dismissal, and that it got there', async () => {
    fastForwardStep.mockResolvedValueOnce({
      ok: true,
      data: { ...weekStep(9, true).data, steeredGames: 0 },
    });
    const user = userEvent.setup();
    render(<CareerFastForwardScreen career={CAREER} runningHere={false} teamNames={NAMES} />);

    await user.click(screen.getByRole('radio', { name: 'Demitido' }));
    expect(screen.getByText('Vai parar na semana da demissão.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Avançar' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Cenário alcançado: técnico demitido.'
    );
    expect(startFastForward).toHaveBeenCalledWith({
      careerId: 'career-1',
      target: { kind: 'scenario', scenario: { kind: 'fired' } },
    });
  });

  it('shows a scenario refused before the run under the buttons, with no week played', async () => {
    const message =
      'Este cenário não é possível: o time foi eliminado nos playoffs de 2026 (Wild Card, semana 18). A carreira está em 2026 · playoffs, semana 19.';
    startFastForward.mockResolvedValueOnce({ ok: false, error: 'invalid_input', message });
    const user = userEvent.setup();
    render(<CareerFastForwardScreen career={CAREER} runningHere={false} teamNames={NAMES} />);

    await user.click(screen.getByRole('radio', { name: 'Campeão' }));
    await user.click(screen.getByRole('button', { name: 'Avançar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(fastForwardStep).not.toHaveBeenCalled();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });

  it('stops a scenario run that cannot get there, with the week and the reason', async () => {
    const message =
      'O avanço parou na semana 2: o jogo do time não terminou como o cenário pedia depois de 40 tentativas. A carreira ficou fechada na semana 1 e ninguém a segura mais.';
    fastForwardStep
      .mockResolvedValueOnce(weekStep(1, false))
      .mockResolvedValueOnce({ ok: false, error: 'not_allowed', message });
    const user = userEvent.setup();
    render(<CareerFastForwardScreen career={CAREER} runningHere={false} teamNames={NAMES} />);

    await user.click(screen.getByRole('radio', { name: 'Campeão' }));
    await user.click(screen.getByRole('button', { name: 'Avançar' }));

    expect(await screen.findByText('Parado')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
  });

  it("offers only the calendar on a player's career, saying why", () => {
    render(
      <CareerFastForwardScreen
        career={{ ...CAREER, ownerIsAdmin: false }}
        runningHere={false}
        teamNames={NAMES}
      />
    );

    expect(screen.queryByText('Cenário')).not.toBeInTheDocument();
    expect(screen.queryByText('Calendário')).not.toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Campeão' })).not.toBeInTheDocument();
    expect(
      screen.getByText(
        'Cenários (vivo, eliminado, campeão, demitido) só existem em carreiras de teste, de contas admin. Esta carreira é de um jogador.'
      )
    ).toBeInTheDocument();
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
