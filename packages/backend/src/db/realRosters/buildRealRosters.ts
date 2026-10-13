import { assignRatings } from './assignRatings';
import { type BodySize, buildPlayerRow } from './buildPlayerRow';
import { contractTerms } from './contractTerms';
import { currentRoster } from './currentRoster';
import { fillStartingSlots } from './fillStartingSlots';
import { generatedRatings } from './generatedRatings';
import { buildSignals, compositeScore } from './playerSignals';
import { latestDepthCharts, mapPositions } from './positionMapping';
import { snapShares, statsById } from './seasonAverages';
import type { ContractRecord, CsvRow, ImportedPlayer, MappedPlayer, SlotBorrow } from './types';

export interface RosterSources {
  roster: CsvRow[];
  depthCharts: CsvRow[];
  contracts: Map<string, ContractRecord>;
  snaps: { current: CsvRow[]; previous: CsvRow[] };
  stats: { current: CsvRow[]; previous: CsvRow[] };
}

export interface RealRosters {
  players: ImportedPlayer[];
  borrows: SlotBorrow[];
  scores: Map<string, number>;
  depthRanks: Map<string, number | null>;
  sourceDate: Date;
}

function median(values: number[]): number {
  const sorted = values.filter((value) => value > 0).sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function bodyMedians(players: MappedPlayer[]): Map<string, BodySize> {
  const medians = new Map<string, BodySize>();
  for (const position of new Set(players.map((player) => player.position))) {
    const group = players.filter((player) => player.position === position);
    medians.set(position, {
      height: median(group.map((player) => Number(player.source.height))),
      weight: median(group.map((player) => Number(player.source.weight))),
    });
  }
  return medians;
}

export function buildRealRosters(sources: RosterSources): RealRosters {
  const charts = latestDepthCharts(sources.depthCharts);
  const latestChart = sources.depthCharts.reduce(
    (latest, row) => (row.dt! > latest ? row.dt! : latest),
    ''
  );
  const sourceDate = new Date(latestChart);

  const mapped = mapPositions(currentRoster(sources.roster), charts);
  const { players, borrows } = fillStartingSlots(mapped);
  const signals = buildSignals(players, {
    snaps: {
      current: snapShares(sources.snaps.current),
      previous: snapShares(sources.snaps.previous),
    },
    stats: {
      current: statsById(sources.stats.current),
      previous: statsById(sources.stats.previous),
    },
    contracts: sources.contracts,
  });
  const scores = new Map(
    players.map((player) => [
      player.id,
      compositeScore(signals.get(player.id)!, Number(player.source.years_exp) || 0),
    ])
  );
  const rated = assignRatings(players, scores, generatedRatings());
  const medians = bodyMedians(players);

  return {
    players: rated.map((player) =>
      buildPlayerRow(
        player,
        contractTerms(
          sources.contracts.get(player.source.gsis_id ?? ''),
          Number(player.source.years_exp) || 0
        ),
        sourceDate,
        medians
      )
    ),
    borrows,
    scores,
    depthRanks: new Map(players.map((player) => [player.id, player.depthRank])),
    sourceDate,
  };
}
