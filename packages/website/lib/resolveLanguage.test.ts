import { describe, expect, it } from 'vitest';

import { resolveLanguage } from './resolveLanguage';

describe('resolveLanguage', () => {
  it('follows the visitor’s choice over the browser', () => {
    expect(resolveLanguage('en-US', 'pt-BR,pt;q=0.9')).toBe('en-US');
    expect(resolveLanguage('pt-BR', 'en-US,en;q=0.9')).toBe('pt-BR');
  });

  it('asks the browser when there is no choice', () => {
    expect(resolveLanguage(undefined, 'pt-BR,pt;q=0.9')).toBe('pt-BR');
    expect(resolveLanguage(undefined, 'en-GB,en;q=0.9')).toBe('en-US');
  });

  it('falls back to English for other languages or no header', () => {
    expect(resolveLanguage(undefined, 'es-ES')).toBe('en-US');
    expect(resolveLanguage(undefined, '')).toBe('en-US');
  });

  it('ignores a choice that is not one of the two languages', () => {
    expect(resolveLanguage('fr-FR', 'pt-BR')).toBe('pt-BR');
  });
});
