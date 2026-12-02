import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

import { selectLeagueOwner } from '@endzone/league/repositories/leagues/leagueRows';
import { closeDueLeagues } from '@endzone/league/services/leagues/closeDueLeagues';

import { leagueCloseDeps } from './leagueWeekClose';
import { sendLeagueWeekClosed } from './sendLeagueWeekClosed';

import { getDatabase } from '@game/server/db/database';

function sameToken(given: string, expected: string): boolean {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(given), digest(expected));
}

export async function handleCloseDue(request: Request): Promise<Response> {
  const expected = process.env.LEAGUE_CRON_TOKEN;
  if (expected === undefined || expected === '') return new Response(null, { status: 503 });
  const header = request.headers.get('authorization') ?? '';
  const given = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  if (!sameToken(given, expected)) return new Response(null, { status: 401 });

  const db = getDatabase();
  const { closed, pending, leagues } = await closeDueLeagues(db, new Date(), leagueCloseDeps());
  for (const league of leagues) {
    const owner = await selectLeagueOwner(db, league.leagueId);
    if (owner !== null) {
      sendLeagueWeekClosed({ authUserId: owner.ownerId }, owner.groupId, league.closes);
    }
  }
  return Response.json({ closed, pending });
}
