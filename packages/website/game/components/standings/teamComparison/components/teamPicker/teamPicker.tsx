import type { TeamPickerProps } from './types';

import { TeamMark } from '@game/components/team/teamMark/teamMark';

const SELECT =
  'h-10 w-full min-w-0 rounded-md border bg-background px-2.5 text-sm sm:w-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function TeamPicker({
  teams,
  team1Id,
  team2Id,
  headToHead,
  onTeam1Change,
  onTeam2Change,
}: TeamPickerProps) {
  const team1 = teams.find((team) => team.id === team1Id);
  const team2 = teams.find((team) => team.id === team2Id);

  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b p-4 sm:gap-4">
      <div className="flex min-w-0 items-center gap-2.5">
        {team1 && <TeamMark team={team1} size="sm" className="hidden h-10 w-10 sm:flex" />}
        <label htmlFor="compare-team1" className="sr-only">
          Team 1
        </label>
        <select
          id="compare-team1"
          className={SELECT}
          value={team1Id}
          onChange={(e) => onTeam1Change(e.target.value)}
        >
          <option value="">Select Team 1</option>
          {teams.map((team) => (
            <option key={team.id} value={team.id}>
              {team.city} {team.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col items-center">
        <span className="font-display font-bold text-muted-foreground">VS</span>
        {headToHead && (
          <span className="font-display text-sm font-semibold tabular-nums">
            {headToHead.team1Wins}–{headToHead.team2Wins}
            {headToHead.ties > 0 && `–${headToHead.ties}`}
          </span>
        )}
      </div>
      <div className="flex min-w-0 items-center justify-end gap-2.5">
        <label htmlFor="compare-team2" className="sr-only">
          Team 2
        </label>
        <select
          id="compare-team2"
          className={SELECT}
          value={team2Id}
          onChange={(e) => onTeam2Change(e.target.value)}
        >
          <option value="">Select Team 2</option>
          {teams
            .filter((team) => team.id !== team1Id)
            .map((team) => (
              <option key={team.id} value={team.id}>
                {team.city} {team.name}
              </option>
            ))}
        </select>
        {team2 && <TeamMark team={team2} size="sm" className="hidden h-10 w-10 sm:flex" />}
      </div>
    </div>
  );
}
