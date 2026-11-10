import { DISMISSAL } from '@endzone/league/domains/job/jobThresholds/jobThresholds';

import type { JobGoalCardProps } from './types';

import { JobPill } from '@game/components/job/jobPill/jobPill';
import { GOAL_LABELS, POSITION_LABELS } from '@game/lib/job/jobLabels';
import { POSITION_TONES } from '@game/lib/job/jobTones';
import { rankLabel } from '@game/lib/job/rankLabel';

const COUNT_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

export function JobGoalCard({ standing, strengthRank }: JobGoalCardProps) {
  const games = COUNT_WORDS[DISMISSAL.STREAK_GAMES] ?? String(DISMISSAL.STREAK_GAMES);
  return (
    <section aria-label="Season goal" className="rounded-lg border bg-card p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wider">Season goal</h2>
      <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
        <span className="font-display text-2xl font-semibold">{GOAL_LABELS[standing.goal]}</span>
        <JobPill tone={POSITION_TONES[standing.goalPosition]}>
          {POSITION_LABELS[standing.goalPosition]}
        </JobPill>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Set before Week 1 from the strength of your lineup, {rankLabel(strengthRank)} of 32. Today
        the team has {standing.wins} {standing.wins === 1 ? 'win' : 'wins'}, and a team like yours
        was expected to have {standing.expectedWins.toFixed(1)} by now.
      </p>
      <div className="mt-3.5 space-y-1 border-t pt-3 text-[13px] leading-relaxed text-muted-foreground">
        <div>
          <strong className="text-foreground">Dismissal line:</strong> job score under{' '}
          {DISMISSAL.STREAK_SCORE_UNDER} for {games} games in a row, after Week{' '}
          {DISMISSAL.GRACE_WEEKS}.
        </div>
        <div>
          <strong className="text-foreground">Black Monday:</strong> job score under{' '}
          {DISMISSAL.BLACK_MONDAY_SCORE_UNDER}, or owner under {DISMISSAL.BLACK_MONDAY_OWNER_UNDER}{' '}
          when the goal was the playoffs or better.
        </div>
      </div>
    </section>
  );
}
