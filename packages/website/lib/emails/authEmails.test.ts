import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { AUTH_EMAILS } from './authEmails';
import { renderAuthEmail } from './renderAuthEmail';

const SUPABASE = path.resolve(__dirname, '../../../../supabase');

describe('the account emails Supabase sends', () => {
  it.each(AUTH_EMAILS)(
    'keeps $name in supabase/templates as its component renders it',
    async (template) => {
      const saved = await readFile(
        path.join(SUPABASE, 'templates', `${template.name}.html`),
        'utf8'
      );

      expect(saved).toBe(await renderAuthEmail(template));
    }
  );

  it.each(AUTH_EMAILS)(
    "links $name's button and its spelled-out link to Supabase's URL",
    async (template) => {
      const html = await renderAuthEmail(template);

      expect(html.match(/href="\{\{ \.ConfirmationURL \}\}"/g)).toHaveLength(2);
      expect(html).toContain('https://redzoneboss.com/brand/wordmark-email.png');
    }
  );

  it('names each template and its subject in the local config', async () => {
    const config = await readFile(path.join(SUPABASE, 'config.toml'), 'utf8');

    for (const { name, subject } of AUTH_EMAILS) {
      const section = new RegExp(
        `\\[auth\\.email\\.template\\.${name}\\]\\nsubject = "${subject.replace(/[.']/g, '\\$&')}"\\ncontent_path = "\\./supabase/templates/${name}\\.html"`
      );
      expect(config).toMatch(section);
    }
  });
});
