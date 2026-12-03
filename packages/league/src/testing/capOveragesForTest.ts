export interface Holding {
  playerId: string;
  teamId: string | null;
  salary: number;
}

// An AI team may pass the cap only through players it signed at the veteran minimum, and those
// contracts outlive the draft that made them, so the exception follows the contract.
export function minimumSigningsAfterDraft(
  previous: ReadonlySet<string>,
  before: ReadonlyMap<string, Holding>,
  after: readonly Holding[],
  minimumSalary: number
): Set<string> {
  const signings = new Set(previous);
  for (const player of after) {
    const held = before.get(player.playerId);
    const signed = held?.teamId !== player.teamId || held?.salary !== player.salary;
    if (!signed) continue;
    signings.delete(player.playerId);
    if (player.teamId !== null && player.salary === minimumSalary) signings.add(player.playerId);
  }
  return signings;
}

export function capOverages(
  after: readonly Holding[],
  signings: ReadonlySet<string>,
  cap: number,
  skipTeam: string
): Map<string, number> {
  const counted = new Map<string, number>();
  for (const player of after) {
    if (player.teamId === null || player.teamId === skipTeam) continue;
    const salary = signings.has(player.playerId) ? 0 : player.salary;
    counted.set(player.teamId, (counted.get(player.teamId) ?? 0) + salary);
  }
  return new Map(
    [...counted]
      .filter(([, payroll]) => payroll > cap)
      .map(([teamId, payroll]) => [teamId, payroll - cap])
  );
}
