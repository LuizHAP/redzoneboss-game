export interface TableSnapshot {
  table: string;
  rows: number;
  /** pg_total_relation_size: heap, TOAST and indexes. */
  bytes: number;
}

export interface TableFootprint {
  table: string;
  rowsPerCareer: number;
  bytesPerCareer: number;
}

export interface CareerFootprint {
  tables: TableFootprint[];
  rowsPerCareer: number;
  bytesPerCareer: number;
  megabytesPer1000Careers: number;
}
