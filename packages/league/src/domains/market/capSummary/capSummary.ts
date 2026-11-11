import type { CapContract, CapSummary } from '@endzone/shared/types/market';

export interface CapPlayer {
  playerId: string;
  name: string;
  position: string;
  overall: number;
  age: number;
  salary: number;
  contractYears: number;
}

const TOP_SALARIES = 5;

function toContract(player: CapPlayer): CapContract {
  return {
    playerId: player.playerId,
    name: player.name,
    position: player.position,
    overall: player.overall,
    age: player.age,
    salary: player.salary,
    yearsLeft: player.contractYears,
  };
}

function bySalary(a: CapPlayer, b: CapPlayer): number {
  return b.salary - a.salary || a.playerId.localeCompare(b.playerId);
}

export function capSummary(players: CapPlayer[], cap: number, floor: number): CapSummary {
  const payroll = players.reduce((sum, player) => sum + player.salary, 0);
  const sorted = [...players].sort(bySalary);
  return {
    payroll,
    cap,
    floor,
    space: cap - payroll,
    belowFloorBy: payroll < floor ? floor - payroll : null,
    expiring: sorted.filter((player) => player.contractYears === 1).map(toContract),
    topSalaries: sorted.slice(0, TOP_SALARIES).map(toContract),
  };
}
