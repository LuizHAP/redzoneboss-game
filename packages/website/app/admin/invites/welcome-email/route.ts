import { verifyAdmin } from '@admin/server/session/verifyAdmin';

import { renderWelcomeEmail } from '@/lib/emails/welcomeEmail/welcomeEmail';

export async function GET(): Promise<Response> {
  if ((await verifyAdmin()) === null) {
    return new Response('Not found', { status: 404 });
  }
  const { html } = await renderWelcomeEmail();
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8' } });
}
