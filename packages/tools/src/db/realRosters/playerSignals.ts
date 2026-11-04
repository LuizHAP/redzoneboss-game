import { blendSeasons, nameKey, percentiles, type SnapShare } from './seasonAverages';
import type { ContractRecord, CsvRow, GamePosition, MappedPlayer, PlayerSignals } from './types';

export interface SignalSources {
  snaps: { current: Map<string, SnapShare>; previous: Map<string, SnapShare> };
  stats: { current: Map<string, CsvRow>; previous: Map<string, CsvRow> };
  contracts: Map<string, ContractRecord>;
}

const LAST_PICK = 257;
const DEPTH_ROLE = [1, 0.6, 0.35];
const OFFENSE = new Set<GamePosition>(['QB', 'RB', 'FB', 'WR', 'TE', 'LT', 'LG', 'C', 'RG', 'RT']);
const SPECIALISTS = new Set<GamePosition>(['K', 'P', 'LS']);

const n = (row: CsvRow, column: string) => Number(row[column]) || 0;
const pressure = (row: CsvRow) =>
  2 * n(row, 'def_sacks') + n(row, 'def_qb_hits') + n(row, 'def_tackles_for_loss');

// Defensive backs have none: coverage stats reward the corners quarterbacks dare to target.
const PRODUCTION: Partial<Record<GamePosition, (row: CsvRow) => number>> = {
  QB: (row) => n(row, 'passing_epa') + n(row, 'rushing_epa'),
  RB: (row) => n(row, 'rushing_yards') + n(row, 'receiving_yards'),
  WR: (row) => n(row, 'receiving_yards') + 10 * n(row, 'receiving_epa'),
  TE: (row) => n(row, 'receiving_yards') + 10 * n(row, 'receiving_epa'),
  DE: pressure,
  DT: pressure,
  NT: pressure,
  OLB: pressure,
  MLB: (row) =>
    n(row, 'def_tackles_solo') +
    0.5 * n(row, 'def_tackle_assists') +
    n(row, 'def_tackles_for_loss'),
};

const WEIGHTS = {
  veteran: { depth: 0.3, snaps: 0.25, contract: 0.25, production: 0.2, draft: 0 },
  young: { depth: 0.35, snaps: 0.25, contract: 0, production: 0.1, draft: 0.3 },
};

function snapShare(player: MappedPlayer, shares: Map<string, SnapShare>): number | undefined {
  const { pfr_id: pfrId, full_name: name, team } = player.source;
  const share = shares.get(pfrId ?? '') ?? shares.get(nameKey(name, team));
  if (share === undefined) return undefined;
  if (SPECIALISTS.has(player.position)) return share.specialTeams;
  return OFFENSE.has(player.position) ? share.offense : share.defense;
}

function perGame(player: MappedPlayer, row: CsvRow | undefined): number | undefined {
  const formula = PRODUCTION[player.position];
  return formula && row ? formula(row) / n(row, 'games') : undefined;
}

export function draftValue(pick: string | undefined): number {
  const number = Number(pick);
  return pick === undefined || pick === '' || !number
    ? 0
    : 1 - (0.9 * (number - 1)) / (LAST_PICK - 1);
}

// A deal signed when a player entered the league prices his draft slot, not his play.
function onRookieDeal(player: MappedPlayer, contract: ContractRecord | undefined): boolean {
  return contract !== undefined && contract.yearSigned <= (Number(player.source.entry_year) || 0);
}

function rankWithinPosition(
  players: MappedPlayer[],
  value: (p: MappedPlayer) => number | undefined
) {
  const result = new Map<string, number>();
  for (const position of new Set(players.map((player) => player.position))) {
    const values = new Map<string, number>();
    for (const player of players.filter((p) => p.position === position)) {
      const v = value(player);
      if (v !== undefined) values.set(player.id, v);
    }
    for (const [id, rank] of percentiles(values)) result.set(id, rank);
  }
  return result;
}

export function buildSignals(
  players: MappedPlayer[],
  sources: SignalSources
): Map<string, PlayerSignals> {
  const gsis = (player: MappedPlayer) => player.source.gsis_id ?? '';
  const contractOf = (p: MappedPlayer) => sources.contracts.get(gsis(p));
  const contract = rankWithinPosition(players, (p) =>
    onRookieDeal(p, contractOf(p)) ? undefined : contractOf(p)?.apyCapPct
  );
  const production = rankWithinPosition(players, (p) =>
    blendSeasons(
      perGame(p, sources.stats.current.get(gsis(p))),
      perGame(p, sources.stats.previous.get(gsis(p)))
    )
  );
  return new Map(
    players.map((player) => [
      player.id,
      {
        depth: DEPTH_ROLE[(player.depthRank ?? 0) - 1] ?? 0.15,
        snaps: blendSeasons(
          snapShare(player, sources.snaps.current),
          snapShare(player, sources.snaps.previous)
        ),
        contract: onRookieDeal(player, contractOf(player))
          ? draftValue(player.source.draft_number)
          : contract.get(player.id),
        production: production.get(player.id),
        draft: draftValue(player.source.draft_number),
      },
    ])
  );
}

export function compositeScore(signals: PlayerSignals, experience: number): number {
  const weights = experience <= 1 ? WEIGHTS.young : WEIGHTS.veteran;
  let total = 0;
  let weight = 0;
  for (const key of ['depth', 'snaps', 'contract', 'production', 'draft'] as const) {
    const value = signals[key];
    if (value === undefined || weights[key] === 0) continue;
    total += weights[key] * value;
    weight += weights[key];
  }
  return weight === 0 ? 0 : total / weight;
}
