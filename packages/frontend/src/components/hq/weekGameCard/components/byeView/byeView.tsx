import type { ByeViewProps } from './types';

export function ByeView({ team, week }: ByeViewProps) {
  return (
    <div className="space-y-2 py-2 text-center">
      <p className="font-display text-5xl font-bold uppercase">Bye week</p>
      <p className="text-sm text-muted-foreground">
        {`${team.city} is off in Week ${week}. The rest of the league plays on.`}
      </p>
    </div>
  );
}
