'use server';

import { loadDismissal } from '@endzone/league/services/job/loadDismissal';
import { advanceSeasonWeek } from '@endzone/league/services/season/advanceSeasonWeek';
import { createGameSchema } from '@endzone/shared/schemas';
import type { SeasonTransition } from '@endzone/shared/types/season';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { outOfThePlayoffs } from '@game/server/analytics/outOfThePlayoffs';
import { sendSeasonTransition } from '@game/server/analytics/sendSeasonTransition';
import { getDatabase } from '@game/server/db/database';
import { liveGameFacade } from '@game/server/liveGame/liveGameFacade';
import type { VerifiedPlayer } from '@game/server/session/types';

const advanceWeekInput = z.object({
  week: createGameSchema.shape.week,
  via: z.enum(['card', 'simulate_rest', 'watch']).default('card'),
});

async function sendDismissal(player: VerifiedPlayer, careerId: string): Promise<void> {
  try {
    const dismissal = await loadDismissal(getDatabase(), careerId);
    if (dismissal === null) return;
    captureServerEvent(player, 'coach_dismissed', {
      reason: dismissal.reason,
      week: dismissal.week,
      job_score: dismissal.score,
      goal: dismissal.goal,
    });
  } catch (error) {
    console.error('[analytics] dismissal not sent:', error);
  }
}

const run = playerAction(
  advanceWeekInput,
  async (player, { week, via }) => {
    if (player.career === null) {
      throw new ActionRefusal('not_allowed', 'Choose a team first');
    }
    const advanced = await advanceSeasonWeek(getDatabase(), {
      seasonId: player.career.seasonId,
      week,
      weekPlayer: liveGameFacade().weekGamePlayer,
    });
    // Closing the last regular-season week starts the playoffs but is no playoff round itself.
    const playoff =
      advanced.status === 'completed' ||
      (advanced.status === 'playoffs' && advanced.transition !== 'playoffs_started');
    captureServerEvent(player, 'week_advanced', {
      week: advanced.currentWeek,
      via,
      playoff,
      out_of_playoffs: playoff
        ? await outOfThePlayoffs(player.career.seasonId, player.career.teamId)
        : false,
    });
    if (advanced.dismissal !== null) {
      await sendDismissal(player, player.career.id);
    }
    if (advanced.blackMonday !== null && advanced.blackMonday.firings > 0) {
      captureServerEvent(player, 'league_coaches_fired', {
        firings: advanced.blackMonday.firings,
        for_owner_trust: advanced.blackMonday.ownerFirings,
      });
    }
    if (advanced.blackMonday?.offer) {
      captureServerEvent(player, 'employed_offer_made', {
        rank_gap: advanced.blackMonday.offer.rankGap,
        job_score: advanced.blackMonday.offer.jobScore,
      });
    }
    if (advanced.offerExpired !== null) {
      captureServerEvent(player, 'employed_offer_answered', {
        answer: 'expired',
        rank_gap: advanced.offerExpired.rankGap,
      });
    }
    if (advanced.pressExpired !== null) {
      captureServerEvent(player, 'press_question_expired', { kind: advanced.pressExpired });
    }
    // The week already moved on: a failed analytics read must not turn that into an error.
    await sendSeasonTransition(
      { ...player, teamId: player.career.teamId, career: player.career },
      player.career.seasonId,
      advanced.transition
    ).catch((error: unknown) => console.error('[analytics] season transition not sent:', error));
    return { currentWeek: advanced.currentWeek, transition: advanced.transition };
  },
  { name: 'advanceWeek', soloOnly: true }
);

export async function advanceWeek(
  input: z.input<typeof advanceWeekInput>
): Promise<ActionResult<{ currentWeek: number; transition: SeasonTransition }>> {
  return run(input);
}
