import { handleCloseDue } from '@game/server/league/handleCloseDue';

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  return handleCloseDue(request);
}

export async function GET(): Promise<Response> {
  return new Response(null, { status: 405, headers: { Allow: 'POST' } });
}
