export interface PayrollPlayer {
  salary: number;
  contractYears: number;
  renewalSalary: number | null;
}

// A contract that ends this season counts only through its pending renewal.
export function nextSeasonPayroll(players: PayrollPlayer[]): number {
  return players.reduce(
    (sum, player) => sum + (player.contractYears > 1 ? player.salary : (player.renewalSalary ?? 0)),
    0
  );
}
