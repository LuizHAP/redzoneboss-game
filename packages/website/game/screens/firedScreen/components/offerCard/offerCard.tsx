import { JOB_START } from '@endzone/league/domains/job/jobThresholds/jobThresholds';

import type { OfferCardProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';
import { Button } from '@game/components/ui/button/button';
import { GOAL_LABELS } from '@game/lib/job/jobLabels';
import { rankLabel } from '@game/lib/job/rankLabel';
import { teamFullName } from '@game/lib/teamNames/teamNames';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="font-display text-[22px] font-bold">{value}</div>
    </div>
  );
}

export function OfferCard({ offer, disabled, onAccept }: OfferCardProps) {
  const { team, record } = offer;
  const name = teamFullName(team);
  return (
    <li className="flex flex-col gap-3 rounded-lg border bg-card p-4">
      <div className="flex items-center gap-3">
        <TeamMark team={team} size="md" />
        <div className="min-w-0">
          <div className="text-xl font-semibold leading-tight">{name}</div>
          <div className="text-[13px] text-muted-foreground">
            {team.conference} {team.division}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Roster" value={rankLabel(offer.strengthRank)} />
        <Stat
          label="This season"
          value={`${record.wins}–${record.losses}${record.ties > 0 ? `–${record.ties}` : ''}`}
        />
        <Stat label="Starts at" value={JOB_START.NEW_TEAM} />
      </div>
      <div className="border-t pt-2.5 text-[13px] text-muted-foreground">
        The owner would set the goal:{' '}
        <strong className="text-foreground">{GOAL_LABELS[offer.goal]}</strong>
      </div>
      <Button className="mt-auto" disabled={disabled} onClick={() => onAccept(offer.id)}>
        Take the {name} job
      </Button>
    </li>
  );
}
