import type { WatchedScore } from '@endzone/league/services/watchGame/types';

import type { ScoringFeedProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { periodLabel } from '@game/lib/gamePlay/periodLabel';

const KIND_LABELS: Record<WatchedScore['kind'], string> = {
  touchdown: 'TD',
  field_goal: 'FG',
  safety: 'SAF',
  two_point: '2PT',
};

export function ScoringFeed({ feed, games }: ScoringFeedProps) {
  const gameOf = new Map(games.map((game) => [game.id, game]));
  return (
    <section className="rounded-lg border bg-card">
      <h2 className="border-b px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Scoring plays
      </h2>
      {feed.length === 0 ? (
        <p className="p-3 text-sm text-muted-foreground">No points yet.</p>
      ) : (
        <ul aria-label="Scoring plays" className="max-h-[32rem] divide-y overflow-y-auto">
          {feed.map((score) => {
            const game = gameOf.get(score.gameId);
            const team = game?.[score.team];
            return (
              <li
                key={`${score.gameId}-${score.quarter}-${score.time}-${score.kind}`}
                className="flex gap-3 p-3"
              >
                {team && <TeamMark team={team} size="sm" />}
                <div className="min-w-0 space-y-0.5">
                  <p className="font-display text-sm font-bold uppercase tracking-wider">
                    {`${team?.abbreviation ?? ''} ${KIND_LABELS[score.kind]}`}
                    <span className="ml-2 text-xs font-semibold text-muted-foreground tabular-nums">
                      {`${periodLabel(score.quarter)} ${score.time}`}
                    </span>
                  </p>
                  <p className="text-sm text-muted-foreground">{score.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
