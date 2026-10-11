import { describe, expect, it } from 'vitest';

import { signupSchema } from './validations';

function messagesFor(data: { name: string; email: string }): string[] {
  const result = signupSchema.safeParse(data);
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
}

describe('signupSchema', () => {
  it('asks for a valid email with the design’s words', () => {
    expect(messagesFor({ name: 'Vince', email: 'not-an-email' })).toEqual([
      'Digite um email válido.',
    ]);
  });

  it('keeps today’s rules for the name, in Portuguese', () => {
    expect(messagesFor({ name: 'V', email: 'vince@example.com' })).toEqual([
      'O nome deve ter pelo menos 2 caracteres',
    ]);
    expect(messagesFor({ name: 'Vince 2', email: 'vince@example.com' })).toEqual([
      'O nome pode conter apenas letras e espaços',
    ]);
  });

  it('accepts a valid name and email', () => {
    expect(messagesFor({ name: 'Vince Lombardi', email: 'vince@example.com' })).toEqual([]);
  });
});
