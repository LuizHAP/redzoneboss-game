export function slotLabel(slot: { round: number; pickInRound: number }): string {
  return `${slot.round}.${String(slot.pickInRound).padStart(2, '0')}`;
}
