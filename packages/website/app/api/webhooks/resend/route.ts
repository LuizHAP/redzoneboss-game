import { receiveResendEvent } from '@admin/server/webhook/receiveResendEvent';

export async function POST(request: Request): Promise<Response> {
  const status = await receiveResendEvent(await request.text(), request.headers);
  return new Response(null, { status });
}
