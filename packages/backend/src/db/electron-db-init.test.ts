import fs from 'fs';
import os from 'os';
import path from 'path';

import Database from 'better-sqlite3';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { closeElectronDatabase, initElectronDatabase } from './electron-db-init';

const NEWEST = '0004_team_game_stats_return_touchdowns.sql';

function boxScoreColumns(dbPath: string): string[] {
  const db = new Database(dbPath);
  const columns = (
    db.prepare('PRAGMA table_info(team_game_stats)').all() as Array<{ name: string }>
  ).map((column) => column.name);
  db.close();
  return columns;
}

describe('initElectronDatabase', () => {
  let userDataPath: string;

  afterEach(() => {
    closeElectronDatabase();
    fs.rmSync(userDataPath, { recursive: true, force: true });
  });

  // An installed desktop app keeps its database across updates.
  it('applies migrations added after the database was created', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    userDataPath = fs.mkdtempSync(path.join(os.tmpdir(), 'endzone-electron-'));
    const dbPath = path.join(userDataPath, 'database', 'endzone.db');
    await initElectronDatabase({ userDataPath });
    closeElectronDatabase();
    const olderInstall = new Database(dbPath);
    olderInstall.prepare('DELETE FROM _migrations WHERE name = ?').run(NEWEST);
    olderInstall.exec('ALTER TABLE team_game_stats DROP COLUMN return_touchdowns');
    olderInstall.close();

    await initElectronDatabase({ userDataPath });

    expect(boxScoreColumns(dbPath)).toContain('return_touchdowns');
  });
});
