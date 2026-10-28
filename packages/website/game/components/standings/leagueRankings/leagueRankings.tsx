import * as React from 'react';

import { RankingRow } from './components/rankingRow/rankingRow';
import { SortHeader } from './components/sortHeader/sortHeader';
import { sortRankings } from './sortRankings';
import type { LeagueRankingsProps, RankingSort, RankingSortColumn } from './types';

import { HqBlock } from '@game/components/hq/hqBlock/hqBlock';
import { cn } from '@game/lib/utils';

const CONFERENCES = [
  [null, 'All'],
  ['AFC', 'AFC'],
  ['NFC', 'NFC'],
] as const;

export function LeagueRankings({
  rankings,
  conferenceFilter = null,
  teamId,
  onConferenceFilterChange,
  onTeamClick,
}: LeagueRankingsProps) {
  const [sort, setSort] = React.useState<RankingSort>({ column: 'rank', direction: 'asc' });
  const shown = React.useMemo(
    () => sortRankings(rankings, conferenceFilter, sort),
    [rankings, conferenceFilter, sort]
  );

  const handleSort = (column: RankingSortColumn) =>
    setSort((current) =>
      current.column === column
        ? { column, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { column, direction: 'asc' }
    );

  const filter = onConferenceFilterChange && (
    <div role="group" aria-label="Conference" className="flex gap-1 rounded-lg bg-muted p-[3px]">
      {CONFERENCES.map(([conference, label]) => (
        <button
          key={label}
          type="button"
          aria-pressed={conferenceFilter === conference}
          onClick={() => onConferenceFilterChange(conference)}
          className={cn(
            'inline-flex h-8 items-center rounded-md px-3.5 text-[13px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            conferenceFilter === conference
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground'
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <div data-testid="league-rankings">
      <HqBlock
        title="League rankings"
        bodyClassName="p-0"
        headerAction={rankings.length > 0 && filter}
      >
        {rankings.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">
            No rankings data available
          </p>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted-foreground">
                    <SortHeader
                      column="rank"
                      label="#"
                      sort={sort}
                      onSort={handleSort}
                      className="w-14 pl-4"
                    />
                    <th scope="col" className="px-2 py-2 font-semibold uppercase tracking-wider">
                      Team
                    </th>
                    {(
                      [
                        ['wins', 'W-L-T'],
                        ['pct', 'PCT'],
                        ['pf', 'PF'],
                        ['pa', 'PA'],
                      ] as const
                    ).map(([column, label]) => (
                      <SortHeader
                        key={column}
                        column={column}
                        label={label}
                        sort={sort}
                        onSort={handleSort}
                        className="text-right"
                      />
                    ))}
                    <SortHeader
                      column="diff"
                      label="+/-"
                      sort={sort}
                      onSort={handleSort}
                      className="pr-4 text-right"
                    />
                  </tr>
                </thead>
                <tbody>
                  {shown.map((team, index) => (
                    <RankingRow
                      key={team.teamId}
                      team={team}
                      band={index < 7 ? 'top' : index >= shown.length - 4 ? 'bottom' : null}
                      isOwn={team.teamId === teamId}
                      {...(onTeamClick !== undefined && { onTeamClick })}
                    />
                  ))}
                </tbody>
              </table>
            </div>
            <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
              {shown.length} teams{conferenceFilter && ` in ${conferenceFilter}`}. Green: the top
              seven. Red: the four worst records.
            </p>
          </>
        )}
      </HqBlock>
    </div>
  );
}
