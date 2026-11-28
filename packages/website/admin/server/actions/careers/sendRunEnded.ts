import 'server-only';

import type { AdminCareer } from '@endzone/league/services/fastForward/listCareers/types';
import { scenarioKey } from '@endzone/league/services/fastForward/scenario/scenarioKey';
import type { CareerPosition, FastForwardMark } from '@endzone/league/services/fastForward/types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';

import type { ServerEventProperties } from '@/lib/analytics/eventProperties';

type RunEvent = ServerEventProperties['admin_career_fast_forwarded'];

const TARGETS: Record<FastForwardMark['target']['kind'], RunEvent['target']> = {
  week: 'week',
  regularSeasonEnd: 'regular_season_end',
  superBowl: 'super_bowl',
  nextSeason: 'next_season',
  scenario: 'scenario',
};

// One event per run, sent as the admin who ran it, whoever ends it.
export function sendRunEnded(
  career: Pick<AdminCareer, 'careerId' | 'teamId' | 'ownerIsAdmin'>,
  mark: FastForwardMark,
  outcome: RunEvent['outcome'],
  at: CareerPosition
): void {
  captureServerEvent({ authUserId: mark.adminUserId, admin: true }, 'admin_career_fast_forwarded', {
    career_id: career.careerId,
    team_id: career.teamId,
    owner_is_admin: career.ownerIsAdmin,
    target: TARGETS[mark.target.kind],
    target_week: mark.target.kind === 'week' ? mark.target.week : null,
    outcome,
    from_year: mark.fromYear,
    from_week: mark.fromWeek,
    to_year: at.year,
    to_week: at.week,
    scenario: mark.target.kind === 'scenario' ? scenarioKey(mark.target.scenario) : null,
    steered_games: mark.target.kind === 'scenario' ? (mark.steeredGames ?? 0) : null,
    attempts: mark.target.kind === 'scenario' ? (mark.attempts ?? 0) : null,
  });
}
