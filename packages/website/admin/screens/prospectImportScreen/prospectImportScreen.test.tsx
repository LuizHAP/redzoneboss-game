import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProspectImportScreen } from './prospectImportScreen';

const importProspects = vi.fn();
vi.mock('@admin/server/actions/importProspects', () => ({
  importProspects: (input: unknown) => importProspects(input),
}));

const KNOWN = { handles: ['marcus'], refs: [['marcus-rovere', 'marcus']] as [string, string][] };

function account(handle: string, ref: string) {
  return { handle, name: handle, kind: 'podcast', score: 4, band: '1k-10k', ref };
}

const ROUND = JSON.stringify({
  round: '2026-10-26',
  prospects: [
    account('@novo', 'novo-link'),
    account('@marcus', 'outro'),
    account('@copia', 'marcus-rovere'),
  ],
});

function paste(text: string) {
  fireEvent.change(screen.getByLabelText('JSON da rodada'), { target: { value: text } });
}

describe('pasting a round', () => {
  beforeEach(() => {
    importProspects.mockReset().mockResolvedValue({
      ok: true,
      data: { added: ['novo'], existing: ['marcus'], invalid: [] },
    });
  });

  it('reviews the round against the pipeline before anything is stored', () => {
    render(<ProspectImportScreen known={KNOWN} />);

    paste(ROUND);

    expect(screen.getByText('1 novo')).toBeInTheDocument();
    expect(screen.getAllByText('Já na pipeline').length).toBeGreaterThan(0);
    expect(screen.getByText('O link já é de outro prospecto')).toBeInTheDocument();
    expect(importProspects).not.toHaveBeenCalled();
  });

  it('adds the new accounts on confirmation and says how many went in', async () => {
    render(<ProspectImportScreen known={KNOWN} />);
    paste(ROUND);

    await userEvent.setup().click(screen.getByRole('button', { name: 'Adicionar 1 à pipeline' }));

    expect(importProspects).toHaveBeenCalledWith({ text: ROUND });
    expect(await screen.findByRole('status')).toHaveTextContent('1 conta entrou na pipeline.');
    expect(screen.getByLabelText('JSON da rodada')).toHaveValue('');
  });

  it('says when the paste is not the round JSON, and offers nothing to add', () => {
    render(<ProspectImportScreen known={KNOWN} />);

    paste('| handle | nome |');

    expect(screen.getByRole('alert')).toHaveTextContent('Isto não é JSON');
    expect(screen.getByRole('button', { name: 'Adicionar 0 à pipeline' })).toBeDisabled();
  });
});
