import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { QueueScreen } from './queueScreen';

import type { ProspectRow } from '@admin/lib/prospects/types';

const actions = vi.hoisted(() => ({
  approveProspect: vi.fn(),
  discardProspect: vi.fn(),
  eraseProspect: vi.fn(),
  markProspectContacted: vi.fn(),
  saveProspectDraft: vi.fn(),
}));
vi.mock('@admin/server/actions/approveProspect', () => ({
  approveProspect: actions.approveProspect,
}));
vi.mock('@admin/server/actions/discardProspect', () => ({
  discardProspect: actions.discardProspect,
}));
vi.mock('@admin/server/actions/eraseProspect', () => ({ eraseProspect: actions.eraseProspect }));
vi.mock('@admin/server/actions/markProspectContacted', () => ({
  markProspectContacted: actions.markProspectContacted,
}));
vi.mock('@admin/server/actions/saveProspectDraft', () => ({
  saveProspectDraft: actions.saveProspectDraft,
}));

function row(over: Partial<ProspectRow> = {}): ProspectRow {
  return {
    id: 'p1',
    handle: 'discord-gm-games',
    name: 'GM Games',
    kind: 'community',
    channel: 'discord',
    url: 'https://discord.com/servers/gm-games',
    sourceUrl: null,
    language: 'en',
    lastContactAt: null,
    followers: null,
    followersVerified: false,
    band: 'unknown',
    score: 5,
    ref: null,
    review: false,
    why: 'Sims de GM',
    notes: 'Pedir a um mod',
    dm: 'Oi!',
    followUp: null,
    status: 'new',
    statusAt: '2026-11-25T12:00:00.000Z',
    statusBy: null,
    statusAdmin: null,
    statusNote: null,
    signups: 0,
    ...over,
  };
}

describe('the queue screen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    for (const action of Object.values(actions)) action.mockResolvedValue({ ok: true, data: null });
  });

  it('shows each prospect with its channel, evidence, approach, message and link', () => {
    render(<QueueScreen rows={[row()]} waiting={2} />);

    expect(screen.getByRole('heading', { name: 'GM Games' })).toBeVisible();
    expect(screen.getByText(/Discord · Comunidade · EN · nota 5/)).toBeVisible();
    expect(screen.getByText('Por que: Sims de GM')).toBeVisible();
    expect(screen.getByLabelText('Mensagem')).toHaveValue('Oi!');
    expect(screen.getByRole('link', { name: 'Abrir o canal' })).toHaveAttribute(
      'href',
      'https://discord.com/servers/gm-games'
    );
    expect(screen.getByText(/Mais 2 esperam a próxima semana/)).toBeVisible();
  });

  it('offers no way to send: only approve first, then mark as contacted by hand', () => {
    const { rerender } = render(<QueueScreen rows={[row()]} waiting={0} />);
    expect(screen.queryByRole('button', { name: /enviar/i })).toBeNull();
    expect(screen.getByRole('button', { name: 'Aprovar' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Marcar como contatado' })).toBeNull();

    rerender(<QueueScreen rows={[row({ status: 'approved' })]} waiting={0} />);
    expect(screen.queryByRole('button', { name: 'Aprovar' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Marcar como contatado' })).toBeVisible();
  });

  it('warns when the prospect was already contacted', () => {
    render(<QueueScreen rows={[row({ lastContactAt: '2026-11-20T12:00:00.000Z' })]} waiting={0} />);

    expect(screen.getByRole('note')).toHaveTextContent('Já contatado em');
  });

  it('saves the edited message and approves through the actions', async () => {
    const user = userEvent.setup();
    render(<QueueScreen rows={[row()]} waiting={0} />);

    await user.clear(screen.getByLabelText('Mensagem'));
    await user.type(screen.getByLabelText('Mensagem'), 'Texto novo');
    await user.click(screen.getByRole('button', { name: 'Salvar mensagem' }));
    await user.click(screen.getByRole('button', { name: 'Aprovar' }));

    expect(actions.saveProspectDraft).toHaveBeenCalledWith({ id: 'p1', dm: 'Texto novo' });
    expect(actions.approveProspect).toHaveBeenCalledWith({ id: 'p1' });
    expect(await screen.findByText('Aprovado.')).toBeVisible();
  });

  it('asks for a reason before discarding, and shows an action refusal', async () => {
    const user = userEvent.setup();
    actions.discardProspect.mockResolvedValue({
      ok: false,
      error: 'not_allowed',
      message: 'Não deu.',
    });
    render(<QueueScreen rows={[row()]} waiting={0} />);

    await user.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(screen.getByRole('button', { name: 'Confirmar descarte' })).toBeDisabled();
    await user.type(screen.getByLabelText('Motivo de descartar GM Games'), 'Regras proíbem');
    await user.click(screen.getByRole('button', { name: 'Confirmar descarte' }));

    expect(actions.discardProspect).toHaveBeenCalledWith({ id: 'p1', reason: 'Regras proíbem' });
    expect(await screen.findByText('Não deu.')).toBeVisible();
  });

  it('says so when the queue is empty', () => {
    render(<QueueScreen rows={[]} waiting={0} />);

    expect(screen.getByText(/Ninguém na fila/)).toBeVisible();
  });
});
