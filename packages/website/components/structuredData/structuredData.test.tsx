import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { serializeJsonLd } from './serializeJsonLd';
import { StructuredData } from './structuredData';

function schemasIn(html: string): Record<string, unknown>[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].map(
    (match) => JSON.parse(match[1] ?? '') as Record<string, unknown>
  );
}

describe('StructuredData', () => {
  it('serves the Organization and WebSite schemas as plain scripts in the HTML', () => {
    const [organization, website] = schemasIn(renderToStaticMarkup(<StructuredData />));

    expect(organization).toMatchObject({
      '@type': 'Organization',
      name: 'Redzone Boss',
      url: 'https://redzoneboss.com',
      sameAs: ['https://www.instagram.com/redzoneboss.game/'],
      logo: 'https://redzoneboss.com/icon.png',
    });
    expect(website).toMatchObject({
      '@type': 'WebSite',
      name: 'Redzone Boss',
      url: 'https://redzoneboss.com',
      inLanguage: 'pt-BR',
    });
    expect(website?.description).toMatch(/^Um simulador de gestão de futebol americano/);
  });

  it('keeps a closing tag in the data from ending the script early', () => {
    const json = serializeJsonLd({ name: '</script><script>alert(1)</script>' });

    expect(json).not.toContain('</script>');
    expect(JSON.parse(json)).toEqual({ name: '</script><script>alert(1)</script>' });
  });
});
