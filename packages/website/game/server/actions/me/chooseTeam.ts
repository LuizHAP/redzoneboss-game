'use server';

import { teams } from '@endzone/database/schema/teams';
import { CareerAlreadyActiveError } from '@endzone/league/services/career/careerAlreadyActiveError';
import { chooseCareerTeam } from '@endzone/league/services/career/chooseCareerTeam';
import { teamSchema } from '@endzone/shared/schemas';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { ActionRefusal } from '../actionRefusal';
import { playerAction } from '../playerAction';
import type { ActionResult } from '../types';

import { captureServerEvent } from '@game/server/analytics/captureServerEvent';
import { teamSummaryColumns, toTeamSummary } from '@game/server/data/league/teamSummary';
import type { TeamSummary } from '@game/server/data/league/types';
import { getDatabase } from '@game/server/db/database';

const chooseTeamInput = z.object({ teamId: teamSchema.shape.id });

const run = playerAction(
  chooseTeamInput,
  async (player, { teamId }) => {
    const db = getDatabase();
    const [team] = await db
      .select(teamSummaryColumns)
      .from(teams)
      .where(eq(teams.id, teamId))
      .limit(1);
    if (team === undefined) {
      throw new ActionRefusal('invalid_input', 'That team does not exist');
    }
    try {
      await chooseCareerTeam(db, player.userId, teamId);
    } catch (error) {
      if (error instanceof CareerAlreadyActiveError) {
        throw new ActionRefusal('not_allowed', 'Your franchise is already changing');
      }
      throw error;
    }
    const summary = toTeamSummary(team);
    captureServerEvent({ ...player, teamId }, 'franchise_chosen', {
      team_id: teamId,
      team: summary.abbreviation,
    });
    return summary;
  },
  { name: 'chooseTeam' }
);

export async function chooseTeam(
  input: z.input<typeof chooseTeamInput>
): Promise<ActionResult<TeamSummary>> {
  return run(input);
}
