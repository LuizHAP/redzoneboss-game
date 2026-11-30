import { useMemo } from 'react';

import type { PlayByPlayListProps } from '../../types';

import { litPlayIndex } from '@game/lib/gamePlay/litPlay';
import { playRowOf, type PlayRow } from '@game/lib/gamePlay/playRow';
import { useTeamMarkColor } from '@game/lib/teamColor/useTeamMarkColor';
import { cn } from '@game/lib/utils';

const REGULATION_QUARTERS = 4;
const TAG_INK: Record<PlayRow['tone'], string> = {
  highlight: 'text-broadcast-amber',
  loss: 'text-broadcast-loss',
  plain: 'text-broadcast-ink',
  injury: 'text-broadcast-loss',
};

/** The game's plays newest first, the play on the field lit; it only shows, a row replays nothing. */
export function PlayByPlayList({
  plays,
  homeTeam,
  awayTeam,
  quarter,
  caption,
}: PlayByPlayListProps) {
  const markOf = useTeamMarkColor();
  const rows = useMemo(
    () => plays.map((event, index) => ({ index, row: playRowOf(event, homeTeam, awayTeam) })),
    [plays, homeTeam, awayTeam]
  );
  const lit = litPlayIndex(plays, caption);
  const barOf = (row: PlayRow) =>
    row.tone === 'highlight'
      ? 'var(--bc-amber)'
      : row.team === null
        ? 'var(--bc-line)'
        : markOf(row.team === 'home' ? homeTeam : awayTeam);

  return (
    <section
      aria-label="Play-by-play"
      className="overflow-hidden rounded-lg border border-broadcast-line bg-broadcast-raised"
    >
      <div className="flex items-center justify-between border-b border-broadcast-line px-4 py-3">
        <h3 className="m-0 font-display text-sm font-medium tracking-[0.1em] text-broadcast-ink">
          PLAY-BY-PLAY
        </h3>
        <span className="text-[13px] text-broadcast-muted">
          {quarter > REGULATION_QUARTERS ? 'OT' : `Q${quarter}`}
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-broadcast-muted">No plays yet</p>
      ) : (
        <ol className="m-0 flex max-h-[420px] list-none flex-col overflow-y-auto p-0">
          {[...rows].reverse().map(({ index, row }) => {
            const isLit = index === lit;
            return (
              <li
                key={index}
                data-testid={row.tone === 'injury' ? 'injury-row' : 'play-row'}
                aria-current={isLit ? 'true' : undefined}
                className={cn(
                  'flex gap-3 border-b border-broadcast-line',
                  isLit && 'bg-[color-mix(in_srgb,var(--bc-live)_8%,transparent)]'
                )}
              >
                <span
                  data-testid="play-row-bar"
                  className="w-1 flex-none"
                  style={{ backgroundColor: barOf(row) }}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1 pb-[11px] pr-4 pt-2.5">
                  <div className="flex items-baseline gap-2.5 tabular-nums">
                    {row.tone === 'injury' && (
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 flex-none self-center rounded-full bg-broadcast-loss"
                      />
                    )}
                    <span className="font-display text-sm text-broadcast-ink">{row.clock}</span>
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold tracking-[0.04em] text-broadcast-muted">
                      {row.situation}
                    </span>
                    <span
                      data-testid="play-row-tag"
                      className={cn(
                        'flex-none font-display text-[13px] font-semibold tracking-[0.04em]',
                        TAG_INK[row.tone]
                      )}
                    >
                      {row.tag}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'm-0 text-sm leading-[1.45] [text-wrap:pretty]',
                      isLit
                        ? 'text-broadcast-ink'
                        : 'text-[color-mix(in_srgb,var(--bc-ink)_85%,transparent)]'
                    )}
                  >
                    {row.description}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
