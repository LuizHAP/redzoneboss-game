import type { CareerFootprint, TableFootprint, TableSnapshot } from './types';

const BYTES_PER_MEGABYTE = 1_000_000;

export function footprintPerUnit(
  before: TableSnapshot[],
  after: TableSnapshot[],
  units: number
): CareerFootprint {
  const start = new Map(before.map((snapshot) => [snapshot.table, snapshot]));
  const tables: TableFootprint[] = after
    .map((snapshot) => {
      const previous = start.get(snapshot.table);
      return {
        table: snapshot.table,
        rowsPerCareer: (snapshot.rows - (previous?.rows ?? 0)) / units,
        bytesPerCareer: (snapshot.bytes - (previous?.bytes ?? 0)) / units,
      };
    })
    .filter((table) => table.rowsPerCareer !== 0 || table.bytesPerCareer !== 0)
    .sort((a, b) => b.bytesPerCareer - a.bytesPerCareer);
  const rowsPerCareer = tables.reduce((sum, table) => sum + table.rowsPerCareer, 0);
  const bytesPerCareer = tables.reduce((sum, table) => sum + table.bytesPerCareer, 0);
  return {
    tables,
    rowsPerCareer,
    bytesPerCareer,
    megabytesPer1000Careers: (bytesPerCareer * 1000) / BYTES_PER_MEGABYTE,
  };
}

export function footprintTable(title: string, footprint: CareerFootprint): string {
  const lines = [
    `| ${title} | Rows | Bytes |`,
    '| --- | ---: | ---: |',
    ...footprint.tables.map(
      (table) =>
        `| ${table.table} | ${round(table.rowsPerCareer)} | ${round(table.bytesPerCareer)} |`
    ),
    `| **Total** | ${round(footprint.rowsPerCareer)} | ${round(footprint.bytesPerCareer)} |`,
  ];
  return `${lines.join('\n')}\n\nMB per 1,000: ${footprint.megabytesPer1000Careers.toFixed(1)}`;
}

function round(value: number): string {
  return value.toLocaleString('en-US', { maximumFractionDigits: 1 });
}
