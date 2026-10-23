import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import { AUTH_EMAILS } from '../../lib/emails/authEmails';
import { renderAuthEmail } from '../../lib/emails/renderAuthEmail';

// The real project's templates are pasted from these files in Authentication → Emails → Templates
const TEMPLATES = path.resolve(__dirname, '../../../../supabase/templates');

async function main() {
  for (const template of AUTH_EMAILS) {
    const file = path.join(TEMPLATES, `${template.name}.html`);
    await writeFile(file, await renderAuthEmail(template));
    console.log(`${template.name}: ${template.subject} → ${path.relative(process.cwd(), file)}`);
  }
}

void main();
