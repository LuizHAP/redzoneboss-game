import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Footer } from './footer';

describe('Footer', () => {
  it('links to the partner, supporter and privacy pages', () => {
    const html = renderToString(<Footer />);

    expect(html).toContain('href="/partners"');
    expect(html).toContain('href="/supporters"');
    expect(html).toContain('href="/privacy"');
  });

  it('opens an email to the project from “Contato”', () => {
    const html = renderToString(<Footer />);

    expect(html).toMatch(/<a href="mailto:redzonebossgame@gmail\.com"[^>]*>Contato<\/a>/);
  });
});
