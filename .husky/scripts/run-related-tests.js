#!/usr/bin/env node

const { execSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const TEST_FILE_REGEX = /(\.test\.|\.spec\.)[tj]sx?$/i;
const TRACKED_EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx'];
const TEST_SUFFIXES = ['test', 'spec'];

function getStagedFiles() {
  try {
    const output = execSync('git diff --cached --name-only --diff-filter=ACMRTUXB', {
      encoding: 'utf8',
    });

    return output
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean)
      .filter((filePath) => {
        const extension = path.extname(filePath);
        return TRACKED_EXTENSIONS.includes(extension);
      });
  } catch (error) {
    console.error('Failed to read staged files', error);
    process.exit(1);
  }
}

function isTestFile(filePath) {
  return TEST_FILE_REGEX.test(filePath);
}

function fileExists(candidatePath) {
  try {
    const stats = fs.statSync(candidatePath);
    return stats.isFile();
  } catch {
    return false;
  }
}

function buildCandidatePaths(filePath) {
  const directory = path.dirname(filePath);
  const extension = path.extname(filePath);
  const baseName = path.basename(filePath, extension);
  const candidates = [];
  const targetExtensions = extension ? [extension] : ['.ts', '.tsx', '.js', '.jsx'];

  targetExtensions.forEach((targetExtension) => {
    TEST_SUFFIXES.forEach((suffix) => {
      candidates.push(path.join(directory, `${baseName}.${suffix}${targetExtension}`));
    });
  });

  return candidates;
}

function collectRelatedTests(files) {
  const testsToRun = new Set();

  files.forEach((filePath) => {
    if (!fileExists(filePath)) {
      return;
    }

    if (isTestFile(filePath)) {
      testsToRun.add(filePath);
      return;
    }

    buildCandidatePaths(filePath).forEach((candidate) => {
      if (fileExists(candidate)) {
        testsToRun.add(candidate);
      }
    });
  });

  return [...testsToRun].sort();
}

function runTests(testFiles) {
  console.log('');
  console.log('Running related tests:');
  testFiles.forEach((testFile) => console.log(`- ${testFile}`));
  console.log('');

  const runForWorkspace = (workspace, files) => {
    if (files.length === 0) return 0;
    // Remove the packages/workspace/ prefix - the path already contains src/
    const relativePaths = files.map((f) => f.replace(new RegExp(`^packages/${workspace}/`), ''));
    const result = spawnSync(
      'npm',
      ['run', 'test', '--workspace=@endzone/' + workspace, '--', ...relativePaths],
      {
        stdio: 'inherit',
        cwd: process.cwd(),
      }
    );
    return result.status ?? 0;
  };

  let exitCode = 0;
  for (const workspace of ['backend', 'website', 'shared', 'engine', 'database', 'league']) {
    const workspaceTests = testFiles.filter((f) => f.startsWith(`packages/${workspace}/`));
    exitCode = runForWorkspace(workspace, workspaceTests) || exitCode;
  }

  if (exitCode !== 0) {
    process.exit(exitCode);
  }
}

function main() {
  const stagedFiles = getStagedFiles();

  if (!stagedFiles.length) {
    process.exit(0);
  }

  const relatedTests = collectRelatedTests(stagedFiles);

  if (!relatedTests.length) {
    console.log('No related tests detected for staged files.');
    process.exit(0);
  }

  runTests(relatedTests);
}

main();
