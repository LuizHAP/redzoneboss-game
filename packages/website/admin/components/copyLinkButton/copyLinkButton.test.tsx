import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CopyLinkButton } from './copyLinkButton';

const LINK = 'https://redzoneboss.com/?ref=forum-a&utm_source=forum-a';

function stubClipboard(writeText: () => Promise<void>) {
  const spy = vi.fn(writeText);
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: spy }, configurable: true });
  return spy;
}

describe('CopyLinkButton', () => {
  afterEach(() => vi.restoreAllMocks());

  it('copies the link', async () => {
    const user = userEvent.setup();
    const writeText = stubClipboard(async () => undefined);
    render(<CopyLinkButton link={LINK} />);

    await user.click(screen.getByRole('button', { name: 'Copiar link' }));

    expect(writeText).toHaveBeenCalledWith(LINK);
    expect(await screen.findByText('Link copiado.')).toBeVisible();
  });

  it('shows the link text when asked to', () => {
    render(<CopyLinkButton link={LINK} alwaysShow />);

    expect(screen.getByText(LINK).tagName).toBe('CODE');
  });

  it('keeps the text out of sight until the clipboard refuses', () => {
    render(<CopyLinkButton link={LINK} />);

    expect(screen.queryByText(LINK)).toBeNull();
  });

  it('says so and keeps the text visible when the clipboard refuses', async () => {
    const user = userEvent.setup();
    stubClipboard(() => Promise.reject(new Error('denied')));
    render(<CopyLinkButton link={LINK} />);

    await user.click(screen.getByRole('button', { name: 'Copiar link' }));

    expect(
      await screen.findByText('Não deu para copiar; selecione o texto e copie.')
    ).toBeVisible();
    expect(screen.getByText(LINK).tagName).toBe('CODE');
  });
});
