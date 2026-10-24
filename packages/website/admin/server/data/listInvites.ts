import 'server-only';

import type { Database } from '@endzone/database/types';
import { sql } from 'drizzle-orm';

import type { InviteRow, WelcomeState } from '@admin/lib/types';

interface InviteQueryRow {
  email: string;
  invited_at: Date | string;
  invited_by: string | null;
  revoked_at: Date | string | null;
  welcome_status: WelcomeState | null;
  welcome_at: Date | string | null;
  welcome_error: string | null;
  account_id: string | null;
  franchise: string | null;
  games_played: number;
  last_game_at: Date | string | null;
  last_access_at: Date | string | null;
}

function iso(value: Date | string): string {
  return new Date(value).toISOString();
}

function isoOrNull(value: Date | string | null): string | null {
  return value === null ? null : iso(value);
}

// Games count only where the career's own team played: the week's other games of the career's
// season are completed too. users.last_login_at is never written, so the last sign-in comes from
// Supabase Auth.
const INVITES = sql`
  select
    i.email,
    i.created_at as invited_at,
    coalesce(inviter.display_name, inviter.email) as invited_by,
    i.revoked_at,
    w.status as welcome_status,
    w.created_at as welcome_at,
    w.error as welcome_error,
    u.id as account_id,
    t.city || ' ' || t.name as franchise,
    coalesce(g.played, 0)::int as games_played,
    g.last_game_at,
    greatest(au.last_sign_in_at, g.last_game_at) as last_access_at
  from public.game_invites i
  left join public.users inviter on inviter.id = i.invited_by
  left join lateral (
    select we.status, we.created_at, we.error from public.welcome_emails we
    where we.invite_email = i.email order by we.created_at desc limit 1
  ) w on true
  left join public.users u on lower(u.email) = i.email
  left join auth.users au on au.id = u.id
  left join public.careers c on c.user_id = u.id and c.status = 'active'
  left join public.teams t on t.id = c.team_id
  left join lateral (
    select count(*) as played, max(gm.updated_at::timestamptz) as last_game_at
    from public.careers uc
    join public.seasons s on s.career_id = uc.id
    join public.games gm on gm.season_id = s.id and gm.status = 'completed'
      and uc.team_id in (gm.home_team_id, gm.away_team_id)
    where uc.user_id = u.id
  ) g on true
  order by i.created_at desc, i.email
`;

/** Every invite with its welcome email, account, franchise and games, newest first. */
export async function listInvites(db: Database): Promise<InviteRow[]> {
  const result = await db.execute(INVITES);
  const rows =
    (result as unknown as { rows?: InviteQueryRow[] }).rows ??
    (result as unknown as InviteQueryRow[]);
  return rows.map((row) => ({
    email: row.email,
    invitedAt: iso(row.invited_at),
    invitedBy: row.invited_by,
    revokedAt: isoOrNull(row.revoked_at),
    welcome:
      row.welcome_status === null || row.welcome_at === null
        ? null
        : { status: row.welcome_status, sentAt: iso(row.welcome_at), error: row.welcome_error },
    hasAccount: row.account_id !== null,
    franchise: row.franchise,
    gamesPlayed: Number(row.games_played),
    lastGameAt: isoOrNull(row.last_game_at),
    lastAccessAt: isoOrNull(row.last_access_at),
  }));
}
