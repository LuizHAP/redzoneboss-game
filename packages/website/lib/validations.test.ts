import { describe, expect, it } from 'vitest';

import { createSignupSchema } from './validations';

function messagesFor(lang: 'pt-BR' | 'en-US', data: { name: string; email: string }): string[] {
  const result = createSignupSchema(lang).safeParse(data);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe('createSignupSchema', () => {
  it('asks for a valid email with the design’s words', () => {
    expect(messagesFor('pt-BR', { name: 'Vince', email: 'not-an-email' })).toEqual([
      'Digite um email válido.',
    ]);
    expect(messagesFor('en-US', { name: 'Vince', email: 'not-an-email' })).toEqual([
      'Enter a valid email address.',
    ]);
  });

  it('keeps today’s rules for the name', () => {
    expect(messagesFor('pt-BR', { name: 'V', email: 'vince@example.com' })).toEqual([
      'O nome deve ter pelo menos 2 caracteres',
    ]);
    expect(messagesFor('en-US', { name: 'Vince 2', email: 'vince@example.com' })).toEqual([
      'Name can only contain letters and spaces',
    ]);
  });

  it('accepts a valid name and email', () => {
    expect(messagesFor('pt-BR', { name: 'Vince Lombardi', email: 'vince@example.com' })).toEqual(
      []
    );
  });
});
