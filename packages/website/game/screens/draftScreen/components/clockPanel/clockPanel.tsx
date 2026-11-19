import Link from 'next/link';

import type { ClockPanelProps } from './types';

import { TeamLabel } from '@game/components/team/teamLabel/teamLabel';
import { Button } from '@game/components/ui/button/button';
import { slotLabel } from '@game/lib/draft/slotLabel';
import { formatMoney } from '@game/lib/market/formatMoney';
import { gamePaths } from '@game/navigation/gamePaths';

const SLOT = 'font-display text-4xl font-bold leading-none tabular-nums';
const TITLE = 'font-display text-lg font-semibold uppercase tracking-wide';
const BOX = 'flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4';

export function ClockPanel({ page, handlers }: ClockPanelProps) {
  const { busy, onAuto, onPass, onSim } = handlers;
  const current = page.currentPick;

  if (page.state === 'complete') {
    return (
      <section className={`${BOX} bg-card`} aria-labelledby="draft-done">
        <div>
          <h2 id="draft-done" className={TITLE}>
            Draft complete
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {page.coachPicks.filter((pick) => pick.prospect !== null).length} rookies signed on
            4-year slot contracts, {formatMoney(page.rookiePayroll)} on the payroll. The undrafted
            prospects are now free agents.
          </p>
          {page.rosterWarning !== null && (
            <p className="mt-1 text-sm font-semibold text-amber-500">
              Roster at {page.rosterWarning.active}: cut down before week 1.
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-11">
            <Link href={gamePaths.market}>Undrafted free agents</Link>
          </Button>
          <Button asChild className="min-h-11">
            <Link href={gamePaths.roster}>See the roster</Link>
          </Button>
        </div>
      </section>
    );
  }

  if (current === null) return null;
  const next = page.coachPicks.find((pick) => pick.outcome === 'pending');

  if (page.state === 'on_clock') {
    return (
      <section className={`${BOX} border-primary bg-primary/10`} aria-labelledby="draft-clock">
        <div className="flex items-center gap-3.5">
          <span className={SLOT}>{slotLabel(current)}</span>
          <div>
            <h2 id="draft-clock" className={TITLE}>
              You are on the clock
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Round {current.round}, pick {current.pickInRound} · slot salary{' '}
              {formatMoney(page.currentSalary ?? 0)} a year for 4 years
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="min-h-11" disabled={busy} onClick={onAuto}>
            Auto-pick
          </Button>
          <Button variant="outline" className="min-h-11" disabled={busy} onClick={onPass}>
            Pass the pick
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className={`${BOX} bg-card`} aria-labelledby="draft-wait">
      <div className="flex items-center gap-3.5">
        <span className={SLOT}>{slotLabel(current)}</span>
        <div>
          <h2 id="draft-wait" className={`${TITLE} flex items-center gap-2`}>
            <TeamLabel team={current.team} size="sm" /> on the clock
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {next === undefined
              ? 'You have no picks left'
              : `Your next pick is ${slotLabel(next)} (#${next.overall}), ${next.overall - current.overall} picks away`}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="min-h-11"
          disabled={busy}
          onClick={() => onSim('next')}
        >
          Next pick
        </Button>
        <Button className="min-h-11" disabled={busy} onClick={() => onSim('to_my_pick')}>
          Sim to my pick
        </Button>
        <Button
          variant="outline"
          className="min-h-11"
          disabled={busy}
          onClick={() => onSim('to_end')}
        >
          Sim to the end
        </Button>
      </div>
    </section>
  );
}
