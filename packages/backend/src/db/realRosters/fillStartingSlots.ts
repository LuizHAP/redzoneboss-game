import type { GamePosition, MappedPlayer, SlotBorrow } from './types';

interface Slot {
  positions: GamePosition[];
  count: number;
  donors: GamePosition[];
}

// The lineup `determineStarters` fills, and where a real team short at a spot finds a body.
export const STARTING_SLOTS: Slot[] = [
  { positions: ['QB'], count: 1, donors: [] },
  { positions: ['RB', 'FB'], count: 2, donors: ['WR'] },
  { positions: ['WR'], count: 3, donors: ['TE', 'RB'] },
  { positions: ['TE'], count: 1, donors: ['WR'] },
  { positions: ['LT'], count: 1, donors: ['RT', 'LG', 'RG'] },
  { positions: ['LG'], count: 1, donors: ['RG', 'C', 'LT', 'RT'] },
  { positions: ['C'], count: 1, donors: ['LG', 'RG', 'LT', 'RT'] },
  { positions: ['RG'], count: 1, donors: ['LG', 'C', 'RT', 'LT'] },
  { positions: ['RT'], count: 1, donors: ['LT', 'RG', 'LG'] },
  { positions: ['DE'], count: 2, donors: ['OLB', 'DT'] },
  { positions: ['DT', 'NT'], count: 2, donors: ['DE'] },
  { positions: ['OLB'], count: 2, donors: ['MLB', 'DE'] },
  { positions: ['MLB', 'ILB'], count: 1, donors: ['OLB'] },
  { positions: ['CB'], count: 2, donors: ['FS', 'SS'] },
  { positions: ['FS'], count: 1, donors: ['SS', 'CB'] },
  { positions: ['SS'], count: 1, donors: ['FS', 'CB'] },
  { positions: ['K'], count: 1, donors: [] },
  { positions: ['P'], count: 1, donors: [] },
  { positions: ['LS'], count: 1, donors: [] },
];

export function slotOf(position: GamePosition): Slot | undefined {
  return STARTING_SLOTS.find((slot) => slot.positions.includes(position));
}

export function byDepth(a: MappedPlayer, b: MappedPlayer): number {
  return (a.depthRank ?? Infinity) - (b.depthRank ?? Infinity) || a.id.localeCompare(b.id);
}

function spare(teamPlayers: MappedPlayer[], donor: GamePosition): MappedPlayer | undefined {
  const donorSlot = slotOf(donor);
  if (donorSlot === undefined) return undefined;
  return teamPlayers
    .filter((player) => donorSlot.positions.includes(player.position))
    .sort(byDepth)
    .slice(donorSlot.count)
    .find((player) => player.position === donor);
}

export function fillStartingSlots(players: MappedPlayer[]): {
  players: MappedPlayer[];
  borrows: SlotBorrow[];
} {
  const result = players.map((player) => ({ ...player }));
  const borrows: SlotBorrow[] = [];

  for (const teamId of [...new Set(result.map((player) => player.teamId))].sort()) {
    const active = () =>
      result.filter((player) => player.teamId === teamId && player.status === 'active');
    for (const slot of STARTING_SLOTS) {
      let filled = active().filter((player) => slot.positions.includes(player.position)).length;
      for (; filled < slot.count; filled++) {
        const donor = slot.donors.map((position) => spare(active(), position)).find(Boolean);
        if (donor === undefined) {
          throw new Error(`${teamId} has no active player for ${slot.positions.join('/')}`);
        }
        const to = slot.positions[0]!;
        borrows.push({ teamId, playerId: donor.id, from: donor.position, to });
        donor.position = to;
        donor.depthRank = null;
      }
    }
  }
  return { players: result, borrows };
}
