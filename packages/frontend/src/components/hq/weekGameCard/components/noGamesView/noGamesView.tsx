import type { HubSeason } from '@endzone/shared/types/hub';

import type { NoGamesViewProps } from './types';

import { HqLink } from '@/components/hq/hqLink/hqLink';
import { recordLabel } from '@/lib/career/recordLabel';
import { getOrdinalSuffix } from '@/lib/gamePlay/getOrdinalSuffix';

const TITLES: Partial<Record<HubSeason['status'], string>> = {
  regular: 'Regular season complete',
  playoffs: 'Season over',
  completed: 'Season complete',
};

export function NoGamesView({ team, season, record }: NoGamesViewProps) {
  const position = record.divisionPosition;
  const standing =
    position === null
      ? ''
      : `, ${position}${getOrdinalSuffix(position)} in the ${team.conference} ${team.division}`;
  const bracket =
    season.status === 'regular' ? " The playoff bracket hasn't been generated yet." : '';

  return (
    <div className="space-y-3 py-2 text-center">
      <p className="font-display text-4xl font-bold uppercase">
        {TITLES[season.status] ?? 'No games left this season'}
      </p>
      <p className="mx-auto max-w-md text-sm text-muted-foreground">
        {`${team.city} finished ${recordLabel(record)}${standing}.${bracket}`}
      </p>
      <HqLink to="/schedule" label="View schedule" />
    </div>
  );
}
