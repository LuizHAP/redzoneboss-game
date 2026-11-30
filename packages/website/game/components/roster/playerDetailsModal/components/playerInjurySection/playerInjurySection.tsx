import type { PlayerInjurySectionProps } from './types';

function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function PlayerInjurySection({ injury }: PlayerInjurySectionProps) {
  const rows: Array<[string, string]> = [
    ['Injury', capitalized(injury.name)],
    ['Weeks left', injury.seasonEnding ? 'Out for the season' : String(injury.weeksLeft)],
    ['Expected back', injury.returnWeek === null ? 'Next season' : `Week ${injury.returnWeek}`],
  ];
  return (
    <section
      aria-label="Injury"
      className="rounded-lg border border-red-500/30 bg-red-500/5 px-4 py-3"
      data-testid="player-injury-section"
    >
      <h3 className="mb-2 font-display text-[13px] font-semibold uppercase tracking-wider text-red-700 dark:text-red-400">
        Injury
      </h3>
      <dl className="grid grid-cols-3 gap-3 text-sm">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
