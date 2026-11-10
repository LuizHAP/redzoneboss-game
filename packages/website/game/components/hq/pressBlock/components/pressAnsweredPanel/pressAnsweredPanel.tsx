import type { PressAnsweredPanelProps } from './types';

import { PressTonePill } from '@game/components/hq/pressBlock/components/pressTonePill/pressTonePill';
import { METER_LABELS } from '@game/lib/job/jobLabels';
import { TEXT_CLASS, deltaTone, signed } from '@game/lib/job/jobTones';
import { pressNote } from '@game/lib/press/pressNote';
import { cn } from '@game/lib/utils';

export function PressAnsweredPanel({ answered }: PressAnsweredPanelProps) {
  const effects = [
    ['owner', answered.effect.owner],
    ['fans', answered.effect.fans],
    ['lockerRoom', answered.effect.lockerRoom],
  ] as const;

  return (
    <div className="flex flex-col gap-3 border-t px-4 py-3.5">
      <div className="grid grid-cols-1 items-baseline gap-1 sm:grid-cols-[112px_minmax(0,1fr)] sm:gap-3">
        <PressTonePill tone={answered.tone} />
        <span className="text-sm leading-snug">{answered.text}</span>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(110px,1fr))] gap-3">
        {effects.map(([meter, delta]) => (
          <li key={meter} className="rounded-lg border px-3 py-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
              {METER_LABELS[meter]}
            </div>
            <div className={cn('font-display text-2xl font-bold', TEXT_CLASS[deltaTone(delta)])}>
              {signed(delta)}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted-foreground">{pressNote(answered)}</p>
    </div>
  );
}
