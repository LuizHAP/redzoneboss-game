import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { findRepositoryRoot, loadEnvironment } from './loadEnvironment';

const KEYS = ['ENDZONE_ONLY_SHARED', 'ENDZONE_BOTH', 'ENDZONE_FROM_SHELL'];
const originalNodeEnv = process.env.NODE_ENV;

function setNodeEnv(value: string | undefined): void {
  if (value === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = value;
  }
}

describe('loadEnvironment', () => {
  let rootDir: string;

  beforeEach(() => {
    rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'endzone-env-'));
    fs.writeFileSync(
      path.join(rootDir, '.env'),
      'ENDZONE_ONLY_SHARED=shared\nENDZONE_BOTH=shared\nENDZONE_FROM_SHELL=shared\n'
    );
    fs.writeFileSync(
      path.join(rootDir, '.env.development.local'),
      'ENDZONE_BOTH=local\nENDZONE_FROM_SHELL=local\n'
    );
  });

  afterEach(() => {
    KEYS.forEach((key) => delete process.env[key]);
    setNodeEnv(originalNodeEnv);
    fs.rmSync(rootDir, { recursive: true, force: true });
  });

  it('loads a value that only the shared file has', () => {
    setNodeEnv('development');

    loadEnvironment(rootDir);

    expect(process.env.ENDZONE_ONLY_SHARED).toBe('shared');
  });

  it.each([undefined, 'development'])(
    'takes the development file value when NODE_ENV is %s',
    (nodeEnv) => {
      setNodeEnv(nodeEnv);

      loadEnvironment(rootDir);

      expect(process.env.ENDZONE_BOTH).toBe('local');
    }
  );

  it('ignores the development file in production', () => {
    setNodeEnv('production');

    loadEnvironment(rootDir);

    expect(process.env.ENDZONE_BOTH).toBe('shared');
  });

  it('keeps a value already set in the shell', () => {
    setNodeEnv('development');
    process.env.ENDZONE_FROM_SHELL = 'shell';

    loadEnvironment(rootDir);

    expect(process.env.ENDZONE_FROM_SHELL).toBe('shell');
  });

  it('loads nothing under test, so tests never see local or real settings', () => {
    setNodeEnv('test');

    loadEnvironment(rootDir);

    expect(process.env.ENDZONE_ONLY_SHARED).toBeUndefined();
  });
});

describe('findRepositoryRoot', () => {
  const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const repositoryRoot = path.resolve(backendRoot, '../..');

  it.each([
    ['the source', 'src/config'],
    ['the bundled server', 'dist'],
  ])('finds the repository from %s', (_where, folder) => {
    expect(findRepositoryRoot(path.join(backendRoot, folder))).toBe(repositoryRoot);
  });
});
