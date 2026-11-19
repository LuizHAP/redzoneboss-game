import 'server-only';

import { DraftRefusal } from '@endzone/league/services/draft/draftRefusal';
import type { DraftScope } from '@endzone/league/services/draft/lockDraft';
import type { CoachOutcome } from '@endzone/league/services/draft/runDraftPicks';

import { ActionRefusal } from '../actionRefusal';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import type { VerifiedPlayer } from '@game/server/session/types';

export function draftScope(player: VerifiedPlayer): DraftScope {
  if (player.career === null) {
    throw new ActionRefusal('not_allowed', 'Choose a team first');
  }
  return {
    careerId: player.career.id,
    teamId: player.career.teamId,
    seasonId: player.career.seasonId,
  };
}

export async function refusing<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof DraftRefusal) {
      throw new ActionRefusal('not_allowed', error.message, undefined, error.code);
    }
    throw error;
  }
}

export function captureCoachOutcomes(
  player: VerifiedPlayer,
  teamId: string,
  outcomes: CoachOutcome[],
  coachRookies: number | null
): void {
  const person = { ...player, teamId };
  for (const outcome of outcomes) {
    if (outcome.outcome === 'drafted') {
      captureServerEvent(person, 'draft_pick_made', {
        by: outcome.by ?? 'auto',
        round: outcome.round,
        position: outcome.position ?? 'unknown',
      });
    } else {
      captureServerEvent(person, 'draft_pick_passed', { reason: outcome.reason ?? 'coach' });
    }
  }
  if (coachRookies !== null)
    captureServerEvent(person, 'draft_completed', { rookies: coachRookies });
}
