// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { PartnerForm } from './partnerForm';

const fetchMock = vi.fn();

function answer(status: number, body: Record<string, unknown>) {
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

async function fill({ consent = true, profileUrl = 'https://x.com/quartapraum' } = {}) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('NOME'), 'Ana Souza');
  await user.type(screen.getByLabelText('EMAIL'), 'ana@example.test');
  await user.type(screen.getByLabelText('LINK DO PERFIL'), profileUrl);
  await user.selectOptions(screen.getByLabelText('PLATAFORMA'), 'podcast');
  await user.selectOptions(screen.getByLabelText('AUDIÊNCIA'), '1k-10k');
  await user.type(screen.getByLabelText('MENSAGEM (OPCIONAL)'), 'Podcast semanal.');
  if (consent) await user.click(screen.getByRole('checkbox'));
  await user.click(screen.getByRole('button', { name: 'ENVIAR CANDIDATURA' }));
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
});

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

describe('PartnerForm', () => {
  it('sends the application with the visit campaign and confirms', async () => {
    sessionStorage.setItem('rzb-campaign', JSON.stringify({ ref: 'indicacao' }));
    answer(200, { success: true });
    render(<PartnerForm />);

    await fill();

    expect(await screen.findByText('Candidatura recebida')).toBeTruthy();
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/partners');
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual({
      name: 'Ana Souza',
      email: 'ana@example.test',
      profileUrl: 'https://x.com/quartapraum',
      platform: 'podcast',
      audience: '1k-10k',
      message: 'Podcast semanal.',
      consent: true,
      website: '',
      ref: 'indicacao',
    });
  });

  it('asks for the consent and sends nothing without it', async () => {
    render(<PartnerForm />);

    await fill({ consent: false });

    expect(await screen.findByText('Marque a autorização para enviar.')).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks for a profile link that starts with https://', async () => {
    render(<PartnerForm />);

    await fill({ profileUrl: 'meu perfil' });

    expect(
      await screen.findByText('Digite o link do seu perfil, começando com https://.')
    ).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the answers and explains when sending fails', async () => {
    answer(500, { error: 'down' });
    render(<PartnerForm />);

    await fill();

    expect((await screen.findByRole('alert')).textContent).toContain('Não foi possível enviar');
    expect((screen.getByLabelText('NOME') as HTMLInputElement).value).toBe('Ana Souza');
  });

  it('links the consent to the privacy policy', () => {
    render(<PartnerForm />);

    expect(screen.getByRole('link', { name: 'política de privacidade' }).getAttribute('href')).toBe(
      '/privacy'
    );
  });
});
