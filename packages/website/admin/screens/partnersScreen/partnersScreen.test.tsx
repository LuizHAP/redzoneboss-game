import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PartnersScreen } from './partnersScreen';

import { buildProspectLink } from '@admin/lib/prospects/prospectLink';
import type { ProspectRow } from '@admin/lib/prospects/types';

const setProspectStatus = vi.fn();
vi.mock('@admin/server/actions/setProspectStatus', () => ({
  setProspectStatus: (input: unknown) => setProspectStatus(input),
}));

function row(overrides: Partial<ProspectRow>): ProspectRow {
  return {
    id: 'p1',
    handle: 'marcus',
    name: 'Marcus Podcast',
    kind: 'podcast',
    channel: 'x',
    url: null,
    sourceUrl: null,
    language: null,
    lastContactAt: null,
    followers: 4200,
    followersVerified: true,
    band: '1k-10k',
    score: 5,
    ref: 'marcus-rovere',
    review: false,
    why: 'Fala de draft',
    notes: 'https://x.com/marcus/status/1',
    dm: 'Oi, Marcus!',
    followUp: 'Oi de novo, Marcus!',
    status: 'new',
    statusAt: '2026-10-24T17:02:00.000Z',
    statusBy: null,
    statusAdmin: null,
    statusNote: null,
    signups: 2,
    ...overrides,
  };
}

const ROWS = [
  row({}),
  row({
    id: 'p2',
    handle: 'fantasy_br',
    followers: null,
    name: 'Fantasy BR',
    kind: 'fantasy',
    ref: null,
    status: 'dm_sent',
    signups: 0,
    dm: null,
    followUp: null,
    why: null,
    notes: null,
  }),
];

describe('the partner pipeline screen', () => {
  beforeEach(() => {
    setProspectStatus.mockReset().mockResolvedValue({ ok: true, data: {} });
  });

  it('shows each prospect with its link to X, audience, partner link and sign-ups, and the totals', () => {
    render(<PartnersScreen rows={ROWS} />);

    expect(screen.getByRole('link', { name: '@marcus' })).toHaveAttribute(
      'href',
      'https://x.com/marcus'
    );
    expect(screen.getByText('4.200 seguidores')).toBeInTheDocument();
    expect(screen.getByText('2 cadastros')).toBeInTheDocument();
    expect(screen.getByText('seguidores não verificados')).toBeInTheDocument();
    expect(screen.getByLabelText('Status de @fantasy_br')).toHaveValue('dm_sent');
    const totals = screen.getByRole('region', { name: 'Resumo' });
    expect(within(totals).getByText('Novos').nextSibling).toHaveTextContent('1');
    expect(within(totals).getByText('DM enviada').nextSibling).toHaveTextContent('1');
    expect(screen.getByText('2 de 2 prospectos')).toBeInTheDocument();
  });

  // The panel showed when a status changed but not that the bot changed it.
  it("says who made each prospect's latest status change, with the bot's note", () => {
    render(
      <PartnersScreen
        rows={[
          row({
            status: 'replied',
            statusBy: 'bot',
            statusNote: 'e-mail para o invite: marcus@example.com',
          }),
          row({ id: 'p2', handle: 'fantasy_br', statusBy: 'admin', statusAdmin: 'luiz' }),
          row({ id: 'p3', handle: 'sem_historico' }),
        ]}
      />
    );

    const [bot, admin, none] = screen.getAllByText(/^desde /);
    expect(bot).toHaveTextContent(/· pelo bot$/);
    expect(admin).toHaveTextContent(/· por luiz$/);
    expect(none).not.toHaveTextContent('·');
    expect(screen.getByText('e-mail para o invite: marcus@example.com')).toBeInTheDocument();
  });

  it('filters by status and searches the handle', async () => {
    const user = userEvent.setup();
    render(<PartnersScreen rows={ROWS} />);

    await user.selectOptions(screen.getByLabelText('Status'), 'dm_sent');
    expect(screen.queryByRole('link', { name: '@marcus' })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Status'), 'all');
    await user.type(screen.getByLabelText('Buscar conta ou link'), '@marc');
    expect(screen.getByText('1 de 2 prospectos')).toBeInTheDocument();
  });

  it('changes a status through the action', async () => {
    const user = userEvent.setup();
    render(<PartnersScreen rows={ROWS} />);

    await user.selectOptions(screen.getByLabelText('Status de @marcus'), 'dm_sent');

    expect(setProspectStatus).toHaveBeenCalledWith({ id: 'p1', status: 'dm_sent' });
  });

  it('puts the status back and says so when the change is refused', async () => {
    setProspectStatus.mockResolvedValue({ ok: false, error: 'failed' });
    const user = userEvent.setup();
    render(<PartnersScreen rows={ROWS} />);

    await user.selectOptions(screen.getByLabelText('Status de @marcus'), 'accepted');

    expect(await screen.findByRole('status')).toHaveTextContent('Não deu para mudar o status.');
    expect(screen.getByLabelText('Status de @marcus')).toHaveValue('new');
  });

  it('opens the DM, the follow-up and the notes, and copies one', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<PartnersScreen rows={ROWS} />);

    const [open] = screen.getAllByRole('button', { name: 'Ver DM' });
    await user.click(open!);
    expect(screen.getByText('Oi de novo, Marcus!')).toBeInTheDocument();
    expect(screen.getByText(/Fala de draft/)).toBeInTheDocument();

    const [copy] = screen.getAllByRole('button', { name: 'Copiar' });
    await user.click(copy!);
    expect(writeText).toHaveBeenCalledWith('Oi, Marcus!');
    expect(screen.getByRole('button', { name: 'Copiado' })).toBeInTheDocument();
  });

  it('says the pipeline is empty before the first round', () => {
    render(<PartnersScreen rows={[]} />);

    expect(screen.getByText(/Nenhum prospecto ainda/)).toBeInTheDocument();
  });

  describe('the prospect link', () => {
    const REDDIT = row({
      id: 'p3',
      handle: 'reddit-football-gm',
      name: 'r/Football GM',
      channel: 'reddit',
      url: 'https://www.reddit.com/r/Football_GM/',
      ref: 'reddit-football-gm',
      signups: 0,
    });

    it('copies the link of a prospect with a ref', async () => {
      const user = userEvent.setup();
      const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
      render(<PartnersScreen rows={[REDDIT]} />);

      await user.click(screen.getByRole('button', { name: 'Copiar link' }));

      expect(writeText).toHaveBeenCalledWith(buildProspectLink('reddit-football-gm', 'reddit'));
      expect(await screen.findByText('Link copiado.')).toBeVisible();
    });

    it('copies the link of a prospect on X that has a ref', async () => {
      const user = userEvent.setup();
      const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
      render(<PartnersScreen rows={[row({})]} />);

      await user.click(screen.getByRole('button', { name: 'Copiar link' }));

      expect(writeText).toHaveBeenCalledWith(buildProspectLink('marcus-rovere', 'x'));
    });

    it('offers no link without a ref', () => {
      render(<PartnersScreen rows={[ROWS[1]!]} />);

      expect(screen.queryByRole('button', { name: 'Copiar link' })).toBeNull();
    });

    it('says so and keeps the text visible when the clipboard refuses', async () => {
      const user = userEvent.setup();
      vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
      render(<PartnersScreen rows={[REDDIT]} />);

      await user.click(screen.getByRole('button', { name: 'Copiar link' }));

      expect(
        await screen.findByText('Não deu para copiar; selecione o texto e copie.')
      ).toBeVisible();
      expect(screen.getByText(buildProspectLink('reddit-football-gm', 'reddit'))).toBeVisible();
    });
  });
});
