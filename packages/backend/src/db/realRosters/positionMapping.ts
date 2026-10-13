import {
  FRONT,
  IGNORED_SLOTS,
  type Pending,
  ROSTER_FRONT,
  ROSTER_GENERIC,
  SAME_SLOT,
  SIDES,
} from './positionTables';
import type {
  BaseDefense,
  CsvRow,
  DepthSlot,
  GamePosition,
  MappedPlayer,
  RosterEntry,
  TeamDepthChart,
} from './types';

// A safety who also lines up in the slot keeps his base spot.
function outranks(slot: DepthSlot, known: DepthSlot): boolean {
  return (
    slot.rank < known.rank ||
    (slot.rank === known.rank && known.slot === 'NB' && slot.slot !== 'NB')
  );
}

export function latestDepthCharts(rows: CsvRow[]): Map<string, TeamDepthChart> {
  const latest = new Map<string, string>();
  for (const row of rows) {
    const team = row.team ?? '';
    if ((row.dt ?? '') > (latest.get(team) ?? '')) latest.set(team, row.dt ?? '');
  }

  const charts = new Map<string, TeamDepthChart>();
  for (const row of rows) {
    const team = row.team ?? '';
    if (row.dt !== latest.get(team)) continue;
    const chart = charts.get(team) ?? { baseDefense: '4-3', slots: new Map<string, DepthSlot>() };
    if (row.pos_grp === 'Base 3-4 D') chart.baseDefense = '3-4';
    const slot = { slot: row.pos_abb ?? '', rank: Number(row.pos_rank) };
    const known = chart.slots.get(row.gsis_id ?? '');
    if (!IGNORED_SLOTS.has(slot.slot) && (known === undefined || outranks(slot, known))) {
      chart.slots.set(row.gsis_id ?? '', slot);
    }
    charts.set(team, chart);
  }
  return charts;
}

function fromSlot(slot: string, base: BaseDefense): GamePosition | undefined {
  return FRONT[base][slot] ?? SAME_SLOT[slot];
}

// The nickel spot is a role: a safety playing it stays a safety.
function fromChart(slot: string, source: CsvRow, base: BaseDefense): Pending | undefined {
  if (slot !== 'NB') return fromSlot(slot, base);
  const label = fromRoster(source, base);
  return label === 'FS' || label === 'SS' || label === 'S' ? label : 'CB';
}

function fromRoster(source: CsvRow, base: BaseDefense): Pending | undefined {
  const charted = source.depth_chart_position ?? '';
  const label = charted !== '' ? charted : (source.position ?? '');
  return ROSTER_FRONT[base][label] ?? ROSTER_GENERIC[label] ?? SAME_SLOT[label];
}

function pickSide(pending: 'T' | 'G' | 'S', teamPlayers: { position: Pending }[]): GamePosition {
  const [left, right] = SIDES[pending];
  const count = (position: GamePosition) =>
    teamPlayers.filter((player) => player.position === position).length;
  return count(right) < count(left) ? right : left;
}

export function mapPositions(
  entries: RosterEntry[],
  charts: Map<string, TeamDepthChart>
): MappedPlayer[] {
  const mapped = entries.map((entry) => {
    const chart = charts.get(entry.source.team ?? '');
    const base = chart?.baseDefense ?? '4-3';
    const slot = chart?.slots.get(entry.source.gsis_id ?? '');
    const charted = slot && fromChart(slot.slot, entry.source, base);
    const position = charted ?? fromRoster(entry.source, base);
    if (position === undefined) {
      throw new Error(`${entry.id} has no game position (${entry.source.depth_chart_position})`);
    }
    const depthRank = slot !== undefined && charted !== undefined ? slot.rank : null;
    return { ...entry, position: position as Pending, depthRank };
  });

  for (const player of mapped) {
    if (player.position === 'T' || player.position === 'G' || player.position === 'S') {
      const teammates = mapped.filter((other) => other.teamId === player.teamId);
      player.position = pickSide(player.position, teammates);
    }
  }
  return mapped as MappedPlayer[];
}
