import 'server-only';

import { createHash } from 'node:crypto';

import type { SendOutcome, WelcomeSend } from './types';

import { renderWelcomeEmail } from '@/lib/emails/welcomeEmail/welcomeEmail';

const BATCH_URL = 'https://api.resend.com/emails/batch';
const FROM = 'Redzone Boss <no-reply@redzoneboss.com>';
// Without the key (a developer machine, a test) nothing leaves: no real inbox gets a test email.
export const NOT_CONFIGURED = 'Envio de email não configurado';

function failAll(sends: WelcomeSend[], error: string): SendOutcome[] {
  return sends.map(({ id }) => ({ id, providerId: null, error }));
}

async function errorOf(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  return body?.message ?? `O serviço de email respondeu ${response.status}`;
}

/**
 * Sends the welcome email to each address in one batch call. The batch is all or nothing, and the
 * emails were checked before, so a refusal fails them all with the service's message.
 */
export async function sendWelcomeEmails(sends: WelcomeSend[]): Promise<SendOutcome[]> {
  const key = process.env.RESEND_API_KEY;
  if (sends.length === 0) return [];
  if (key === undefined || key === '') return failAll(sends, NOT_CONFIGURED);

  const { subject, html, text } = await renderWelcomeEmail();
  const batchKey = createHash('sha256')
    .update(sends.map(({ id }) => id).join(','))
    .digest('hex');
  try {
    const response = await fetch(BATCH_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `welcome-${batchKey}`,
      },
      body: JSON.stringify(
        sends.map(({ email }) => ({
          from: FROM,
          to: [email],
          subject,
          html,
          text,
          tags: [{ name: 'kind', value: 'welcome' }],
        }))
      ),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return failAll(sends, await errorOf(response));
    const { data } = (await response.json()) as { data?: { id: string }[] };
    return sends.map(({ id }, i) => {
      const providerId = data?.[i]?.id ?? null;
      return { id, providerId, error: providerId === null ? 'Sem confirmação do envio' : null };
    });
  } catch (error) {
    return failAll(sends, error instanceof Error ? error.message : String(error));
  }
}
