import { describe, expect, it } from 'vitest';

import { PRIVACY_UPDATED_AT, privacySections } from './privacySections';

const section = (title: string) => privacySections.find((candidate) => candidate.title === title);
const itemsOf = (title: string) => section(title)?.items ?? [];

describe('the privacy policy and mamãe virei dev', () => {
  it('tells what is kept in the browser for 30 days, and that the database does not get it', () => {
    const kept = itemsOf('O que guardamos').find((item) =>
      item.startsWith('Quem chega pelo mamãe virei dev')
    );

    expect(kept).toContain('30 dias');
    expect(kept).toContain('banco de dados');
  });

  it('tells why the sign-up is reported', () => {
    expect(
      itemsOf('Para que usamos').some((item) => item.startsWith('Avisar o mamãe virei dev'))
    ).toBe(true);
  });

  it('names the new recipient and the opt-out signal', () => {
    const shared = (section('Com quem compartilhamos')?.paragraphs ?? []).join(' ');

    expect(shared).toContain('mamãe virei dev');
    expect(shared).toContain('Global Privacy Control');
  });

  it('tells how long the id is kept', () => {
    expect(
      itemsOf('Por quanto tempo').some((item) =>
        item.startsWith('Número do clique do mamãe virei dev')
      )
    ).toBe(true);
  });

  it('moves the update date', () => {
    expect(PRIVACY_UPDATED_AT).toBe('8 de dezembro de 2026');
  });
});
