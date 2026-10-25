// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { SignupForm } from './signupForm';

const trackEvent = vi.fn();
vi.mock('@/lib/analytics/trackEvent', () => ({
  trackEvent: (...args: unknown[]) => trackEvent(...args),
}));

const fetchMock = vi.fn();

function answer(status: number, body: object) {
  fetchMock.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
}

async function fillAndSend(name: string, email: string) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('NOME'), name);
  await user.type(screen.getByLabelText('EMAIL'), email);
  await user.click(screen.getByRole('button', { name: 'CADASTRAR' }));
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockReset();
  trackEvent.mockClear();
  window.location.hash = '';
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('SignupForm', () => {
  it('posts the name, the email and the empty bot trap, then confirms', async () => {
    answer(200, { success: true, message: 'Successfully signed up!' });
    render(<SignupForm />);

    await fillAndSend('Vince Lombardi', 'vince@example.com');

    expect(await screen.findByText('Você está no elenco')).toBeTruthy();
    expect(screen.getByText('CADASTRO CONFIRMADO')).toBeTruthy();
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual({
      name: 'Vince Lombardi',
      email: 'vince@example.com',
      website: '',
    });
    expect(trackEvent).toHaveBeenCalledWith('newsletter_signup', expect.anything());
  });

  it('sends the campaign of the visit with the sign-up', async () => {
    sessionStorage.setItem(
      'rzb-campaign',
      JSON.stringify({ ref: 'quarta-pra-uma', utmMedium: 'podcast' })
    );
    answer(200, { success: true, message: 'Successfully signed up!' });
    render(<SignupForm />);

    await fillAndSend('Vince Lombardi', 'vince@example.com');

    expect(await screen.findByText('Você está no elenco')).toBeTruthy();
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)).toEqual({
      name: 'Vince Lombardi',
      email: 'vince@example.com',
      website: '',
      ref: 'quarta-pra-uma',
      utmMedium: 'podcast',
    });
    sessionStorage.clear();
  });

  it('links its consent line to the privacy policy', () => {
    render(<SignupForm />);

    expect(screen.getByRole('link', { name: 'Política de privacidade' }).getAttribute('href')).toBe(
      '/privacy'
    );
  });

  it('keeps the confirmation on screen', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    answer(200, { success: true });
    render(<SignupForm />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });

    await user.type(screen.getByLabelText('NOME'), 'Vince Lombardi');
    await user.type(screen.getByLabelText('EMAIL'), 'vince@example.com');
    await user.click(screen.getByRole('button', { name: 'CADASTRAR' }));
    await screen.findByText('Você está no elenco');

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.getByText('Você está no elenco')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'CADASTRAR' })).toBeNull();
  });

  it('confirms a repeated email the same way', async () => {
    answer(200, { success: true, message: 'You are already signed up!' });
    render(<SignupForm />);

    await fillAndSend('Vince Lombardi', 'vince@example.com');

    expect(await screen.findByText('Você está no elenco')).toBeTruthy();
    expect(screen.queryByText('You are already signed up!')).toBeNull();
  });

  it('asks for a valid email and sends nothing', async () => {
    render(<SignupForm />);

    await fillAndSend('Vince Lombardi', 'vince@');

    expect(await screen.findByText('Digite um email válido.')).toBeTruthy();
    expect(screen.getByLabelText('EMAIL').getAttribute('aria-invalid')).toBe('true');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says when there were too many attempts', async () => {
    answer(429, { error: 'Too many requests' });
    render(<SignupForm />);

    await fillAndSend('Vince Lombardi', 'vince@example.com');

    expect(
      await screen.findByText(
        'Muitas tentativas. Por favor, aguarde alguns minutos antes de tentar novamente.'
      )
    ).toBeTruthy();
  });

  it('keeps what was typed when the server fails', async () => {
    answer(500, {});
    render(<SignupForm />);

    await fillAndSend('Vince Lombardi', 'vince@example.com');

    expect(await screen.findByText('Erro ao cadastrar. Tente novamente.')).toBeTruthy();
    expect((screen.getByLabelText('NOME') as HTMLInputElement).value).toBe('Vince Lombardi');
    expect((screen.getByLabelText('EMAIL') as HTMLInputElement).value).toBe('vince@example.com');
  });

  it('never shows the server’s English error text', async () => {
    answer(500, { error: 'Failed to save signup. Please try again later.' });
    render(<SignupForm />);

    await fillAndSend('Vince Lombardi', 'vince@example.com');

    expect(await screen.findByText('Erro ao cadastrar. Tente novamente.')).toBeTruthy();
    expect(screen.queryByText(/Failed to save signup/)).toBeNull();
  });

  it('puts the cursor in the name field when the page goes to #signup', async () => {
    render(<SignupForm />);

    act(() => {
      window.location.hash = '#signup';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });

    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByLabelText('NOME'));
    });
  });
});
