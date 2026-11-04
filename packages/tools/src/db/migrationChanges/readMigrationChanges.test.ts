import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { readMigrationChanges } from './readMigrationChanges';

// The pre-commit hook runs these tests with GIT_DIR and GIT_INDEX_FILE set to the repository being
// committed; without dropping them, the throwaway repository's commits land in the real one.
const withoutGitVariables = (): NodeJS.ProcessEnv =>
  Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));

describe('readMigrationChanges', () => {
  let repoRoot: string;

  const git = (...args: string[]) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.email=ci@endzone.test',
        '-c',
        'user.name=CI',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: repoRoot, encoding: 'utf8', env: withoutGitVariables() }
    );

  const write = (relativePath: string, contents: string) => {
    const filePath = path.join(repoRoot, 'supabase/migrations', relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, contents);
  };

  const commit = (message: string) => {
    git('add', '-A');
    git('commit', '--quiet', '--no-verify', '-m', message);
  };

  beforeEach(() => {
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'migration-changes-'));
    git('init', '--quiet');
    fs.writeFileSync(path.join(repoRoot, 'README.md'), 'outside the migrations\n');
    write('20261007000001_first.sql', 'create table a (id int);\n');
    write('20261007000002_second.sql', 'create table b (id int);\n');
    write('meta/_journal.json', '{"entries":2}\n');
    commit('main');
  });

  afterEach(() => {
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });

  it('lists the migrations on the base and what the head adds, changes or removes', () => {
    write('20261007000001_first.sql', 'create table a (id bigint);\n');
    write('20261108000000_third.sql', 'create table c (id int);\n');
    write('meta/_journal.json', '{"entries":3}\n');
    fs.writeFileSync(path.join(repoRoot, 'README.md'), 'changed too\n');
    commit('pull request');

    const result = readMigrationChanges(repoRoot, 'HEAD^1');

    expect(result.migrationsOnMain).toEqual([
      '20261007000001_first.sql',
      '20261007000002_second.sql',
    ]);
    expect(result.changes).toEqual([
      { status: 'M', path: '20261007000001_first.sql' },
      { status: 'A', path: '20261108000000_third.sql', contents: 'create table c (id int);\n' },
      { status: 'M', path: 'meta/_journal.json' },
    ]);
  });

  it('shows a renamed migration as removed and added', () => {
    fs.renameSync(
      path.join(repoRoot, 'supabase/migrations/20261007000002_second.sql'),
      path.join(repoRoot, 'supabase/migrations/20261108000000_second.sql')
    );
    commit('rename');

    const result = readMigrationChanges(repoRoot, 'HEAD^1');

    expect(result.changes).toEqual([
      { status: 'D', path: '20261007000002_second.sql' },
      { status: 'A', path: '20261108000000_second.sql', contents: 'create table b (id int);\n' },
    ]);
  });

  it("throws git's own message when the base does not exist", () => {
    expect(() => readMigrationChanges(repoRoot, 'no-such-ref')).toThrow(/no-such-ref/);
  });

  it('reads the repository it is given inside a git hook, where GIT_DIR points elsewhere', () => {
    write('20261108000000_third.sql', 'create table c (id int);\n');
    commit('pull request');
    const committing = fs.mkdtempSync(path.join(os.tmpdir(), 'repository-being-committed-'));
    execFileSync('git', ['init', '--quiet'], { cwd: committing, env: withoutGitVariables() });
    const previous = { dir: process.env.GIT_DIR, index: process.env.GIT_INDEX_FILE };
    process.env.GIT_DIR = path.join(committing, '.git');
    process.env.GIT_INDEX_FILE = path.join(committing, '.git', 'index');

    try {
      expect(readMigrationChanges(repoRoot, 'HEAD^1').changes).toEqual([
        { status: 'A', path: '20261108000000_third.sql', contents: 'create table c (id int);\n' },
      ]);
    } finally {
      process.env.GIT_DIR = previous.dir;
      process.env.GIT_INDEX_FILE = previous.index;
      if (previous.dir === undefined) delete process.env.GIT_DIR;
      if (previous.index === undefined) delete process.env.GIT_INDEX_FILE;
      fs.rmSync(committing, { recursive: true, force: true });
    }
  });
});
