import { pretty, render } from '@react-email/render';

import type { AuthEmailTemplate } from './authEmails';

/** The HTML Supabase sends for one account email, as supabase/templates keeps it. */
export async function renderAuthEmail({ email }: AuthEmailTemplate): Promise<string> {
  return pretty(await render(email));
}
