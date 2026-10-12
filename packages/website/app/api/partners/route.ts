import { NextRequest, NextResponse } from 'next/server';

import { savePartnerApplication } from '@/lib/partners/savePartnerApplication';
import { checkRateLimit, getClientIdentifier } from '@/lib/rateLimit';
import { partnerApplicationSchema } from '@/lib/validations';

export async function POST(request: NextRequest) {
  const identifier = getClientIdentifier(request);
  const rateLimit = checkRateLimit(identifier);
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: 'Muitas tentativas. Aguarde alguns minutos.' },
      {
        status: 429,
        headers: { 'Retry-After': Math.ceil((rateLimit.resetTime - Date.now()) / 1000).toString() },
      }
    );
  }

  const body = (await request.json()) as Record<string, unknown>;
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return NextResponse.json({ success: true });
  }

  const parsed = partnerApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados inválidos.',
        details: parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const result = await savePartnerApplication(parsed.data, {
    ipAddress: identifier,
    userAgent: request.headers.get('user-agent') ?? '',
    campaign: body,
  });

  return result === 'failed'
    ? NextResponse.json({ error: 'Não foi possível enviar. Tente de novo.' }, { status: 500 })
    : NextResponse.json({ success: true });
}
