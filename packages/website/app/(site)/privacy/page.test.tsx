import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import PrivacyPage, { metadata } from './page';

import { SITE_CONFIG } from '@/lib/constants';

const html = renderToString(<PrivacyPage />);

describe('the privacy policy page', () => {
  it('names the controller and how to reach it', () => {
    expect(html).toContain('Política de privacidade');
    expect(html).toContain(SITE_CONFIG.email);
    expect(html).toMatch(/Última atualização/);
  });

  it('lists what each form keeps', () => {
    for (const item of [
      'nome',
      'email',
      'idioma',
      'endereço IP',
      'descrição do navegador',
      'origem',
      'link do perfil',
      'faixa de audiência',
    ]) {
      expect(html).toContain(item);
    }
  });

  it('names the analytics tools the site loads', () => {
    expect(html).toContain('PostHog');
    expect(html).toContain('Google Analytics');
  });

  // The game's analytics name the player by the account id and count these moments.
  it("covers the game's accounts and what its analytics record", () => {
    expect(html).toContain('Contas do jogo: email, nome de usuário');
    expect(html).toContain('as escolhas feitas durante a partida');
    expect(html).toContain(
      'ligados ao identificador da conta e a se ela é convidada ou de administrador, nunca ao email'
    );
    expect(html).toContain('Resend');
  });

  it('says what Google, Apple and Discord pass on when a player signs in with them', () => {
    expect(html).toContain('Entrada com Google, Apple ou Discord');
    expect(html).toContain('o seu email, o seu nome e a foto do perfil');
    expect(html).toContain('Google, Apple e Discord (entrada na conta');
  });

  it('gives purposes, legal basis, retention, rights and how to withdraw', () => {
    expect(html).toContain('Para que usamos');
    expect(html).toContain('art. 7º');
    expect(html).toContain('12 meses');
    expect(html).toContain('art. 18');
    expect(html).toMatch(/revogar o consentimento/);
  });

  it('sits between the site header and the footer', () => {
    expect(html).toMatch(/^<header[\s\S]*<main>[\s\S]*<\/main><footer/);
  });

  it('has its own title and address', () => {
    expect(metadata.title).toBe('Política de privacidade · Redzone Boss');
    expect(metadata.alternates).toEqual({ canonical: '/privacy' });
  });
});
